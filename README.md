# X AI News Bot

A standalone Node.js bot that pulls recent AI headlines from RSS feeds and posts one to your X account every hour.

## Setup

1. Copy `.env.example` to `.env`.
2. Fill in your X API credentials.
3. Run `npm run bot:post:dry` to preview a post.
4. Run `npm run bot:post` to publish once.

## GitHub Actions schedule

The workflow in `.github/workflows/x-ai-news-bot.yml` runs at the top of every hour.

Add these repository secrets before enabling it:
- `X_API_KEY`
- `X_API_SECRET`
- `X_ACCESS_TOKEN`
- `X_ACCESS_TOKEN_SECRET`
- Optional: `AI_NEWS_FEEDS`, `AI_NEWS_EXCLUDE_KEYWORDS`, `AI_NEWS_HASHTAGS`, `AI_NEWS_PREFIX`
