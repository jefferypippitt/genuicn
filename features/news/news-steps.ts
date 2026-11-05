import { listOf } from "@/features/chat/lookup";
import { loadNews } from "@/features/news/news-requests";
import { isNewsRange } from "@/features/news/news-schema";
import type { CardLookup } from "@/features/chat/lookup";
import type { NewsData, NewsRange } from "@/features/news/news-schema";

function propertiesOf(properties: Record<string, unknown>) {
  return {
    range: (isNewsRange(properties.range)
      ? properties.range
      : "week") satisfies NewsRange,
    topic: typeof properties.topic === "string" ? properties.topic.trim() : "",
  };
}

function isNewsData(value: unknown): value is NewsData {
  return (
    typeof value === "object" &&
    value !== null &&
    "headlines" in value &&
    Array.isArray(value.headlines)
  );
}

export const newsLookup: CardLookup = {
  intent: (topics) => `The latest news on ${listOf(topics)}`,
  load: (properties) => {
    const { topic, range } = propertiesOf(properties);
    return loadNews(topic, range);
  },
  // Each headline's own site, once the search lands; the search service until then.
  resultSources: (result) =>
    isNewsData(result)
      ? result.headlines.map((headline) => ({
          href: headline.url,
          label: headline.source,
        }))
      : [],
  sources: () => [{ href: "https://parallel.ai/", label: "parallel.ai" }],
  subject: (properties) => propertiesOf(properties).topic || null,
};
