const DEFAULT_FEEDS = [
  "https://openai.com/news/rss.xml",
  "https://www.anthropic.com/news/rss.xml",
  "https://blog.google/technology/ai/rss/",
  "https://techcrunch.com/category/artificial-intelligence/feed/",
  "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml",
];

export function getRequiredEnv(name) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getBotConfig() {
  const feedUrls = process.env.AI_NEWS_FEEDS
    ? process.env.AI_NEWS_FEEDS.split(",").map((value) => value.trim()).filter(Boolean)
    : DEFAULT_FEEDS;

  const excludeKeywords = process.env.AI_NEWS_EXCLUDE_KEYWORDS
    ? process.env.AI_NEWS_EXCLUDE_KEYWORDS.split(",").map((value) => value.trim().toLowerCase()).filter(Boolean)
    : ["podcast", "event", "webinar"];

  const xApiKey = process.env.X_API_KEY?.trim() || "";
  const xApiSecret = process.env.X_API_SECRET?.trim() || "";
  const xAccessToken = process.env.X_ACCESS_TOKEN?.trim() || "";
  const xAccessTokenSecret = process.env.X_ACCESS_TOKEN_SECRET?.trim() || "";
  const dryRun = process.env.DRY_RUN === "true";

  if (!dryRun) {
    getRequiredEnv("X_API_KEY");
    getRequiredEnv("X_API_SECRET");
    getRequiredEnv("X_ACCESS_TOKEN");
    getRequiredEnv("X_ACCESS_TOKEN_SECRET");
  }

  return {
    dryRun,
    feedUrls,
    excludeKeywords,
    hashtags: process.env.AI_NEWS_HASHTAGS?.trim() || "#AI #MachineLearning",
    linkCount: Number(process.env.X_SHORT_URL_LENGTH || "23"),
    maxPostLength: Number(process.env.X_MAX_POST_LENGTH || "280"),
    postPrefix: process.env.AI_NEWS_PREFIX?.trim() || "",
    xApiKey,
    xApiSecret,
    xAccessToken,
    xAccessTokenSecret,
  };
}
