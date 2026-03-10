function decodeXmlEntities(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function getTagValue(block, tagName) {
  const match = block.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)<\\/${tagName}>`, "i"));
  return match ? stripTags(decodeXmlEntities(match[1])) : "";
}

function getAttributeValue(block, tagName, attributeName) {
  const tagMatch = block.match(new RegExp(`<${tagName}[^>]*${attributeName}="([^"]+)"[^>]*/?>`, "i"));
  return tagMatch ? decodeXmlEntities(tagMatch[1]) : "";
}

function extractEntries(xml) {
  const itemMatches = [...xml.matchAll(/<item\b[\s\S]*?<\/item>/gi)].map((match) => match[0]);
  if (itemMatches.length > 0) {
    return itemMatches;
  }

  return [...xml.matchAll(/<entry\b[\s\S]*?<\/entry>/gi)].map((match) => match[0]);
}

function normalizeUrl(url) {
  return url.replace(/\?.*$/, "").replace(/\/$/, "");
}

export function parseFeedXml(xml, sourceUrl) {
  return extractEntries(xml)
    .map((entry) => {
      const title = getTagValue(entry, "title");
      const link = getTagValue(entry, "link") || getAttributeValue(entry, "link", "href");
      const pubDate = getTagValue(entry, "pubDate") || getTagValue(entry, "updated") || getTagValue(entry, "published");
      const description = getTagValue(entry, "description") || getTagValue(entry, "summary") || getTagValue(entry, "content");

      return {
        title,
        url: link,
        publishedAt: pubDate ? new Date(pubDate).toISOString() : null,
        description,
        sourceUrl,
      };
    })
    .filter((item) => item.title && item.url)
    .map((item) => ({
      ...item,
      normalizedUrl: normalizeUrl(item.url),
    }));
}

export async function fetchFeedItems(feedUrl) {
  const response = await fetch(feedUrl, {
    headers: {
      "user-agent": "hearth-light-ai-news-bot/1.0",
      accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feed ${feedUrl}: ${response.status} ${response.statusText}`);
  }

  const xml = await response.text();
  return parseFeedXml(xml, feedUrl);
}
