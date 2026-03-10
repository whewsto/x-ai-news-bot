import crypto from "node:crypto";

function percentEncode(value) {
  return encodeURIComponent(value)
    .replace(/[!'()*]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`);
}

function createNonce() {
  return crypto.randomBytes(16).toString("hex");
}

function createTimestamp() {
  return Math.floor(Date.now() / 1000).toString();
}

function buildSignatureBaseString(method, url, params) {
  const parameterString = Object.entries(params)
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .map(([key, value]) => `${percentEncode(key)}=${percentEncode(value)}`)
    .join("&");

  return [method.toUpperCase(), percentEncode(url), percentEncode(parameterString)].join("&");
}

function buildSigningKey(apiSecret, accessTokenSecret) {
  return `${percentEncode(apiSecret)}&${percentEncode(accessTokenSecret)}`;
}

function buildAuthorizationHeader(params) {
  const oauthPairs = Object.entries(params)
    .filter(([key]) => key.startsWith("oauth_"))
    .sort(([leftKey], [rightKey]) => leftKey.localeCompare(rightKey))
    .map(([key, value]) => `${percentEncode(key)}="${percentEncode(value)}"`);

  return `OAuth ${oauthPairs.join(", ")}`;
}

async function signedRequest({ method, url, body, credentials, query = {} }) {
  const oauthParams = {
    oauth_consumer_key: credentials.apiKey,
    oauth_nonce: createNonce(),
    oauth_signature_method: "HMAC-SHA1",
    oauth_timestamp: createTimestamp(),
    oauth_token: credentials.accessToken,
    oauth_version: "1.0",
  };

  const bodyParams = body && typeof body === "object" && !(body instanceof URLSearchParams) ? {} : Object.fromEntries(body ?? []);
  const signatureParams = { ...oauthParams, ...query, ...bodyParams };
  const signatureBaseString = buildSignatureBaseString(method, url, signatureParams);
  const signingKey = buildSigningKey(credentials.apiSecret, credentials.accessTokenSecret);

  oauthParams.oauth_signature = crypto
    .createHmac("sha1", signingKey)
    .update(signatureBaseString)
    .digest("base64");

  const response = await fetch(
    query && Object.keys(query).length > 0 ? `${url}?${new URLSearchParams(query).toString()}` : url,
    {
      method,
      headers: {
        authorization: buildAuthorizationHeader(oauthParams),
        "content-type": "application/json",
      },
      body: body ? JSON.stringify(body) : undefined,
    },
  );

  if (!response.ok) {
    const details = await response.text();
    throw new Error(`X API request failed (${response.status} ${response.statusText}): ${details}`);
  }

  return response.json();
}

export async function getMyRecentPosts(credentials, maxResults = 10) {
  const me = await signedRequest({
    method: "GET",
    url: "https://api.twitter.com/2/users/me",
    credentials,
  });

  const timeline = await signedRequest({
    method: "GET",
    url: `https://api.twitter.com/2/users/${me.data.id}/tweets`,
    credentials,
    query: {
      exclude: "replies,retweets",
      max_results: String(maxResults),
      "tweet.fields": "entities",
    },
  });

  return timeline.data ?? [];
}

export async function createPost(credentials, text) {
  return signedRequest({
    method: "POST",
    url: "https://api.twitter.com/2/tweets",
    credentials,
    body: { text },
  });
}
