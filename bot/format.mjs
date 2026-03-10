function truncateToWordBoundary(value, maxLength) {
  if (value.length <= maxLength) {
    return value;
  }

  const candidate = value.slice(0, Math.max(0, maxLength - 1));
  const lastSpace = candidate.lastIndexOf(" ");
  const safeValue = lastSpace > 40 ? candidate.slice(0, lastSpace) : candidate;

  return `${safeValue.trim()}…`;
}

export function pickStory(items, excludeKeywords, recentUrls) {
  const filtered = items
    .filter((item) => !recentUrls.has(item.normalizedUrl))
    .filter((item) => {
      const haystack = `${item.title} ${item.description}`.toLowerCase();
      return !excludeKeywords.some((keyword) => haystack.includes(keyword));
    })
    .sort((left, right) => {
      const leftTime = left.publishedAt ? Date.parse(left.publishedAt) : 0;
      const rightTime = right.publishedAt ? Date.parse(right.publishedAt) : 0;
      return rightTime - leftTime;
    });

  return filtered[0] ?? null;
}

export function composePost({ item, hashtags, maxPostLength, linkCount, postPrefix }) {
  const normalizedHashtags = hashtags.trim();
  const prefix = postPrefix ? `${postPrefix.trim()}\n\n` : "";
  const xLengthBudget = Math.max(60, maxPostLength - (prefix.length + 2 + linkCount + 2 + normalizedHashtags.length));
  const rawLengthBudget = Math.max(60, maxPostLength - (prefix.length + 2 + item.url.length + 2 + normalizedHashtags.length));
  const availableTitleLength = Math.min(xLengthBudget, rawLengthBudget);
  const title = truncateToWordBoundary(item.title.trim(), availableTitleLength);

  return `${prefix}${title}\n\n${item.url}\n\n${normalizedHashtags}`;
}
