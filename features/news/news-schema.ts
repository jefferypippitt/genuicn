import { z } from "zod";

export const NEWS_RANGES = ["day", "week", "month"] as const;
export type NewsRange = (typeof NEWS_RANGES)[number];

export const RANGE_LABEL: Record<NewsRange, string> = {
  day: "24h",
  month: "Month",
  week: "Week",
};

export const RANGE_DAYS: Record<NewsRange, number> = {
  day: 1,
  month: 30,
  week: 7,
};

export function isNewsRange(value: unknown): value is NewsRange {
  return (NEWS_RANGES as readonly unknown[]).includes(value);
}

export interface Headline {
  readonly title: string;
  readonly url: string;
  /**
  The site's host without www, like apnews.com.
  */
  readonly source: string;
  /**
  The day the article came out, YYYY-MM-DD, when the page says.
  */
  readonly published: string | null;
}

export interface NewsData {
  readonly topic: string;
  readonly range: NewsRange;
  /**
  When the search ran, in ms.
  */
  readonly asOf: number;
  readonly headlines: readonly Headline[];
}

/**
What the curating model returns: the search results worth showing, by their number, each with a clean headline and its date.
*/
export const newsPicksSchema = z.object({
  headlines: z
    .array(
      z.object({
        published: z
          .string()
          .nullable()
          .describe(
            "The day the article was published, YYYY-MM-DD, from its own text when it states one, otherwise from the result's date. Null when neither says."
          ),
        result: z
          .number()
          .describe("The number of the search result this headline is."),
        title: z
          .string()
          .describe(
            "The article's headline, without the site's name or section."
          ),
      })
    )
    .describe("The picked articles, newest first."),
});
export type NewsPicks = z.infer<typeof newsPicksSchema>;

const MS_PER_DAY = 86_400_000;

/**
The first day a range covers, YYYY-MM-DD: yesterday for the last 24 hours (dates are whole days), a week or a month back otherwise.
*/
export function rangeStart(range: NewsRange, now = Date.now()): string {
  const start = new Date(now - RANGE_DAYS[range] * MS_PER_DAY);
  return start.toISOString().slice(0, 10);
}

const SHORT_DATE = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

function shortDate(time: number): string {
  return SHORT_DATE.format(time);
}

/**
How long ago a day was, the way a news list says it: Today, Yesterday, 3 days ago, then the date. Without `now` (while the server renders, before the reader's own date is known) it is always the date.
*/
export function publishedLabel(day: string | null, now: number | null): string {
  if (!day) {
    return "";
  }
  const time = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(time)) {
    return "";
  }
  if (now === null) {
    return shortDate(time);
  }
  // The article dates are calendar days, so they count from the reader's own today, not UTC's: at 7 pm in New York it is already tomorrow in UTC.
  const local = new Date(now);
  const today = Date.UTC(
    local.getFullYear(),
    local.getMonth(),
    local.getDate()
  );
  const days = Math.round((today - time) / MS_PER_DAY);
  if (days <= 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  return days < 7 ? `${days} days ago` : shortDate(time);
}

/**
The card in one sentence, for screen readers and the model.
*/
export function summarizeNews(data: NewsData): string {
  const count = data.headlines.length;
  return `${count} ${count === 1 ? "headline" : "headlines"} on ${data.topic}`;
}
