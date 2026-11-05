import type { NewsData, NewsRange } from "@/features/news/news-schema";

/**
One request per topic and range, shared by every card that asks within ten minutes, the same time the API route caches for. The thinking steps start it and the card reuses it.
*/
const sharedNewsRequests = new Map<
  string,
  { expiresAt: number; news: Promise<NewsData> }
>();
const REUSE_MS = 600_000;

function newsKey(topic: string, range: NewsRange) {
  return `${topic.trim().toLowerCase()}:${range}`;
}

async function fetchNews(topic: string, range: NewsRange) {
  const response = await fetch(
    `/api/news?${new URLSearchParams({ range, topic: topic.trim() })}`
  );
  const body = (await response.json()) as NewsData | { error: string };
  if (!response.ok || "error" in body) {
    throw new Error(
      "error" in body ? body.error : `News request failed: ${response.status}`
    );
  }
  return body;
}

async function requestNews(key: string, topic: string, range: NewsRange) {
  try {
    return await fetchNews(topic, range);
  } catch (error) {
    sharedNewsRequests.delete(key);
    throw error;
  }
}

export function loadNews(topic: string, range: NewsRange) {
  const key = newsKey(topic, range);
  const hit = sharedNewsRequests.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.news;
  }
  const news = requestNews(key, topic, range);
  sharedNewsRequests.set(key, { expiresAt: Date.now() + REUSE_MS, news });
  return news;
}

/**
Seeds the cache with saved data, so a replayed chat shows the headlines it recorded.
*/
export function primeNews(topic: string, range: NewsRange, data: NewsData) {
  sharedNewsRequests.set(newsKey(topic, range), {
    expiresAt: Infinity,
    news: Promise.resolve(data),
  });
}
