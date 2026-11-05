import "server-only";
import { createSearchTool } from "@parallel-web/ai-sdk-tools";
import { generateText, Output } from "ai";
import { newsPicksSchema, rangeStart } from "@/features/news/news-schema";
import { isNewsSource, NEWS_SOURCES } from "@/features/news/news-sources";
import { hostOf } from "@/lib/url-host";
import type {
  Headline,
  NewsData,
  NewsPicks,
  NewsRange,
} from "@/features/news/news-schema";

/**
Picking headlines is reading, not research, so it uses the same small model as the chart research.
*/
const DEFAULT_NEWS_MODEL = "anthropic/claude-haiku-5.5";
const SEARCH_RESULTS = 20;
const EXCERPT_CHARS = 1200;
const MAX_HEADLINES = 6;
const MAX_PER_SITE = 2;
const TIMEOUT_MS = 30_000;

export class NewsNotFoundError extends Error {
  constructor(topic: string, options?: ErrorOptions) {
    super(`No recent news found for "${topic}".`, options);
    this.name = "NewsNotFoundError";
  }
}

interface RawResult {
  readonly url?: string;
  readonly title?: string | null;
  readonly excerpts?: readonly string[];
  readonly publish_date?: string | null;
}

function hasResults(value: unknown): value is { results: RawResult[] } {
  return (
    typeof value === "object" &&
    value !== null &&
    "results" in value &&
    Array.isArray(value.results)
  );
}

const WHITESPACE = /\s+/gu;

interface Found {
  readonly url: string;
  readonly title: string;
  readonly excerpt: string;
  readonly date: string | null;
}

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", {
  month: "long",
  timeZone: "UTC",
  year: "numeric",
});

/**
Parallel's search, limited to pages dated on or after the range's first day. Advanced mode with a dated query finds far more single articles than basic mode, which returns many tag and index pages. Its dates are often the day a page was crawled, so the model checks them against the article's own text next.
*/
async function searchNews(
  topic: string,
  after: string,
  model: string,
  abortSignal: AbortSignal
): Promise<Found[]> {
  const search = createSearchTool({
    client_model: model,
    excerpts: { max_chars_per_result: EXCERPT_CHARS },
    max_results: SEARCH_RESULTS,
    mode: "advanced",
    source_policy: { after_date: after, include_domains: [...NEWS_SOURCES] },
  });
  const now = new Date();
  const response = await search.execute?.(
    {
      objective: `Recent news articles about ${topic}, published on or after ${after}, from news outlets and official announcements. Single articles, not topic or tag pages.`,
      search_queries: [
        `${topic} news`,
        `${topic} ${MONTH_YEAR.format(now)}`,
        `${topic} latest`,
      ],
    },
    { abortSignal, context: {}, messages: [], toolCallId: "news" }
  );
  if (!hasResults(response)) {
    throw new NewsNotFoundError(topic);
  }
  return (
    response.results
      // The search is already limited to the list; checking again here means no other site can reach the model or the card.
      .filter(
        (result): result is typeof result & { url: string } =>
          Boolean(result.url) && isNewsSource(hostOf(result.url ?? ""))
      )
      .map((result) => ({
        date: result.publish_date ?? null,
        excerpt: (result.excerpts ?? []).join(" ").replaceAll(WHITESPACE, " "),
        title: result.title?.trim() || hostOf(result.url),
        url: result.url,
      }))
  );
}

function pickPrompt(topic: string, after: string, found: readonly Found[]) {
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const results = found
    .map(
      (item, index) =>
        `[${index + 1}] ${item.title}\nURL: ${item.url}\nSearch date: ${item.date ?? "unknown"}\nExcerpt: ${item.excerpt}`
    )
    .join("\n\n");
  return `Today is ${today}. Pick the news articles about "${topic}" from these search results, for a headlines card.

Rules:
- Only single news articles or posts. Leave out tag, topic, category and home pages, video pages with no story, wikis, product and shop pages, and anything not about the topic.
- Only articles published on or after ${after}. The search date is often the day the page was crawled, so trust a date in the excerpt over it ("Friday, May 22 2026", "Updated Nov 3"), and leave out articles the excerpt shows are older.
- One article per story: when several cover the same event, keep the best-known outlet.
- At most ${MAX_PER_SITE} from one site, and at most ${MAX_HEADLINES} in all, newest first.
- Write in English even when a page isn't.
- If nothing fits, return no headlines rather than padding the list.

Search results:

${results}`;
}

async function pickHeadlines(
  topic: string,
  after: string,
  found: readonly Found[],
  model: string,
  abortSignal: AbortSignal
): Promise<NewsPicks> {
  const { output } = await generateText({
    abortSignal,
    instructions:
      "You pick and tidy real news headlines from search results. Never invent an article, a headline, a date or a fact that the result doesn't show.",
    model,
    output: Output.object({ schema: newsPicksSchema }),
    prompt: pickPrompt(topic, after, found),
  });
  return output;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/u;

/**
The picks as headlines: each tied back to its search result, dated in range, one per URL, no more than two per site, newest first.
*/
function toHeadlines(
  picks: NewsPicks,
  found: readonly Found[],
  after: string
): Headline[] {
  const seen = new Set<string>();
  const perSite = new Map<string, number>();
  const headlines: Headline[] = [];
  for (const pick of picks.headlines) {
    const item = found[pick.result - 1];
    const published =
      pick.published && DAY.test(pick.published) ? pick.published : null;
    const isTooOld = published !== null && published < after;
    const source = item ? hostOf(item.url) : "";
    const fromSite = perSite.get(source) ?? 0;
    if (!item || isTooOld || fromSite >= MAX_PER_SITE || seen.has(item.url)) {
      continue;
    }
    seen.add(item.url);
    perSite.set(source, fromSite + 1);
    headlines.push({
      published,
      source,
      title: pick.title.trim() || item.title,
      url: item.url,
    });
  }
  return headlines
    .toSorted((left, right) =>
      (right.published ?? "").localeCompare(left.published ?? "")
    )
    .slice(0, MAX_HEADLINES);
}

/**
The latest headlines on a topic: one Parallel search for pages from the range, then a small model keeps the real, recent, distinct articles with clean headlines.
*/
export async function getNews(
  topic: string,
  range: NewsRange
): Promise<NewsData> {
  const query = topic.trim();
  if (!query) {
    throw new NewsNotFoundError(topic);
  }
  if (!process.env.PARALLEL_API_KEY) {
    throw new Error(
      "PARALLEL_API_KEY is missing. Add it to .env.local to load live news."
    );
  }
  const model = process.env.NEWS_MODEL || DEFAULT_NEWS_MODEL;
  const abortSignal = AbortSignal.timeout(TIMEOUT_MS);
  const after = rangeStart(range);

  const found = await searchNews(query, after, model, abortSignal);
  if (found.length === 0) {
    throw new NewsNotFoundError(query);
  }
  const picks = await pickHeadlines(query, after, found, model, abortSignal);
  const headlines = toHeadlines(picks, found, after);
  if (headlines.length === 0) {
    throw new NewsNotFoundError(query);
  }
  return { asOf: Date.now(), headlines, range, topic: query };
}
