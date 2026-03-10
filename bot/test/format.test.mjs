import test from "node:test";
import assert from "node:assert/strict";

import { composePost, pickStory } from "../format.mjs";
import { parseFeedXml } from "../rss.mjs";

test("parseFeedXml reads rss items", () => {
  const xml = `<?xml version="1.0"?>
  <rss>
    <channel>
      <item>
        <title>New model release</title>
        <link>https://example.com/story?utm_source=test</link>
        <pubDate>Mon, 09 Mar 2026 10:00:00 GMT</pubDate>
        <description><![CDATA[Some summary]]></description>
      </item>
    </channel>
  </rss>`;

  const items = parseFeedXml(xml, "https://example.com/feed");

  assert.equal(items.length, 1);
  assert.equal(items[0].normalizedUrl, "https://example.com/story");
});

test("pickStory skips excluded keywords and recent urls", () => {
  const stories = [
    {
      title: "AI webinar later today",
      description: "Event",
      normalizedUrl: "https://example.com/1",
      publishedAt: "2026-03-09T12:00:00.000Z",
    },
    {
      title: "Major AI release",
      description: "Fresh product announcement",
      normalizedUrl: "https://example.com/2",
      publishedAt: "2026-03-09T11:00:00.000Z",
    },
  ];

  const picked = pickStory(stories, ["webinar"], new Set(["https://example.com/1"]));

  assert.equal(picked?.normalizedUrl, "https://example.com/2");
});

test("composePost respects the size budget", () => {
  const text = composePost({
    item: {
      title: "A".repeat(400),
      url: "https://example.com/story",
    },
    hashtags: "#AI #News",
    maxPostLength: 280,
    linkCount: 23,
    postPrefix: "AI news",
  });

  assert.ok(text.length <= 280);
  assert.match(text, /^AI news/);
});
