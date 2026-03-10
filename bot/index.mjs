import { getBotConfig } from "./config.mjs";
import { composePost, pickStory } from "./format.mjs";
import { fetchFeedItems } from "./rss.mjs";
import { createPost, getMyRecentPosts } from "./x-client.mjs";

function extractNormalizedUrlsFromPosts(posts) {
  const urls = new Set();

  for (const post of posts) {
    for (const url of post.entities?.urls ?? []) {
      if (url.expanded_url) {
        urls.add(url.expanded_url.replace(/\?.*$/, "").replace(/\/$/, ""));
      }
    }
  }

  return urls;
}

async function main() {
  const config = getBotConfig();
  const credentials = config.xApiKey
    ? {
    apiKey: config.xApiKey,
    apiSecret: config.xApiSecret,
    accessToken: config.xAccessToken,
    accessTokenSecret: config.xAccessTokenSecret,
      }
    : null;

  const feedResults = await Promise.allSettled(config.feedUrls.map((feedUrl) => fetchFeedItems(feedUrl)));
  const items = feedResults.flatMap((result) => (result.status === "fulfilled" ? result.value : []));
  const failedFeeds = feedResults.filter((result) => result.status === "rejected");

  if (failedFeeds.length === config.feedUrls.length) {
    throw new Error("All AI news feeds failed to load.");
  }

  const recentPosts = credentials ? await getMyRecentPosts(credentials) : [];
  const recentUrls = extractNormalizedUrlsFromPosts(recentPosts);
  const selectedItem = pickStory(items, config.excludeKeywords, recentUrls);

  if (!selectedItem) {
    console.log("No fresh AI news item found to post.");
    return;
  }

  const text = composePost({
    item: selectedItem,
    hashtags: config.hashtags,
    maxPostLength: config.maxPostLength,
    linkCount: config.linkCount,
    postPrefix: config.postPrefix,
  });

  if (config.dryRun) {
    console.log("Dry run enabled. Skipping post.");
    console.log(text);
    return;
  }

  if (!credentials) {
    throw new Error("Missing X credentials. Set X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, and X_ACCESS_TOKEN_SECRET.");
  }

  const result = await createPost(credentials, text);
  console.log(`Posted successfully: ${result.data.id}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
