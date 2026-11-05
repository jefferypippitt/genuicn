"use client";

import { ArrowUpRight } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { CARD_FRAME as SHARED_CARD_FRAME } from "@/lib/card-frame";
import { cn } from "@/lib/utils";
import {
  NEWS_RANGES,
  RANGE_LABEL,
  publishedLabel,
  summarizeNews,
} from "@/features/news/news-schema";
import type { ReactNode } from "react";
import type {
  Headline,
  NewsData,
  NewsRange,
} from "@/features/news/news-schema";

export type NewsCardState = "streaming" | "loading" | "ready" | "error";

const CARD_FRAME = `${SHARED_CARD_FRAME} flex w-full max-w-lg flex-col gap-1`;
const SKELETON_ROWS = 4;

/**
The site's icon from Google's favicon service, which answers with a plain globe for a site that has none, so the row never shows a broken image.
*/
function faviconUrl(host: string): string {
  const query = new URLSearchParams({ domain: host, sz: "64" });
  return `https://www.google.com/s2/favicons?${query}`;
}

const Favicon = ({ host }: { readonly host: string }) => (
  // eslint-disable-next-line @next/next/no-img-element, react-doctor/nextjs-no-img-element -- a 16px icon from any site; next/image would force every news host into the installer's next.config
  <img
    src={faviconUrl(host)}
    alt=""
    width={16}
    height={16}
    loading="lazy"
    className="mt-0.5 size-4 shrink-0 rounded-sm"
  />
);

function unsubscribe() {
  // Nothing to stop: the card doesn't watch the clock, it reads the date when it renders.
}

function subscribe() {
  return unsubscribe;
}

/**
Midnight of the reader's own today, which stays the same all day, so React can compare it between renders.
*/
function readToday(): number {
  const now = new Date();
  return now.setHours(0, 0, 0, 0);
}

function readNoToday(): null {
  return null;
}

/**
The reader's today, or null while the server renders and the page hydrates. "Today" and "3 days ago" depend on the reader's date, so a prerendered page shows the plain date until it runs in the browser.
*/
function useToday(): number | null {
  return useSyncExternalStore(subscribe, readToday, readNoToday);
}

const HeadlineRow = ({ headline }: { readonly headline: Headline }) => {
  const today = useToday();
  const when = publishedLabel(headline.published, today);
  return (
    <li>
      <a
        href={headline.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group focus-visible:ring-ring hover:bg-muted/60 -mx-2 flex items-start gap-2.5 rounded-lg px-2 py-2 transition-colors outline-none focus-visible:ring-2"
      >
        <Favicon host={headline.source} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 text-sm leading-snug font-medium text-pretty">
            {headline.title}
          </span>
          <span className="text-muted-foreground flex min-w-0 gap-1.5 text-xs">
            <span className="truncate">{headline.source}</span>
            {when ? (
              <>
                <span aria-hidden>·</span>
                <span className="shrink-0">{when}</span>
              </>
            ) : null}
          </span>
        </span>
        <ArrowUpRight
          aria-hidden
          className="text-muted-foreground/60 group-hover:text-foreground group-focus-visible:text-foreground mt-0.5 size-4 shrink-0 transition-colors"
        />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </li>
  );
};

const RangeSwitch = ({
  range,
  onSelect,
}: {
  readonly range: NewsRange;
  readonly onSelect: (range: NewsRange) => void;
}) => (
  <fieldset className="bg-muted flex shrink-0 gap-0.5 rounded-lg p-0.5">
    <legend className="sr-only">Range</legend>
    {NEWS_RANGES.map((option) => {
      const isSelected = option === range;
      return (
        <button
          key={option}
          type="button"
          aria-pressed={isSelected}
          onClick={() => onSelect(option)}
          className={cn(
            "focus-visible:ring-ring rounded-md px-2 py-0.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2",
            isSelected
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {RANGE_LABEL[option]}
        </button>
      );
    })}
  </fieldset>
);

const Header = ({
  topic,
  isWriting = false,
  children,
}: {
  readonly topic?: string;
  readonly isWriting?: boolean;
  readonly children?: ReactNode;
}) => (
  <header className="flex min-h-6 items-center justify-between gap-3">
    {topic ? (
      <p className="min-w-0 truncate text-sm">
        <span className="text-muted-foreground">News · </span>
        <span className="font-semibold">{topic}</span>
        {isWriting ? <span className="text-muted-foreground">…</span> : null}
      </p>
    ) : (
      <div className="bg-muted h-3.5 w-36 animate-pulse rounded" />
    )}
    {children}
  </header>
);

export const NewsCardSkeleton = ({
  topic,
  streaming = false,
  className,
}: {
  readonly topic?: string;
  readonly streaming?: boolean;
  readonly className?: string;
}) => (
  <output className={cn(CARD_FRAME, className)}>
    <span className="sr-only">
      {topic ? `Loading news on ${topic}` : "Loading news"}
    </span>
    <Header topic={topic} isWriting={streaming} />
    <ul aria-hidden className="flex flex-col">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={index} className="flex items-start gap-2.5 py-2">
          <div className="bg-muted mt-0.5 size-4 shrink-0 animate-pulse rounded-sm" />
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="bg-muted h-4 w-full animate-pulse rounded" />
            <div className="bg-muted h-3 w-32 animate-pulse rounded" />
          </div>
        </li>
      ))}
    </ul>
  </output>
);

const NewsError = ({
  topic,
  message,
  className,
}: {
  readonly topic?: string;
  readonly message: string;
  readonly className?: string;
}) => (
  <div role="alert" className={cn(CARD_FRAME, className)}>
    <p className="text-sm font-semibold">
      {topic ? `No news on ${topic}` : "Couldn't load the news"}
    </p>
    <p className="text-muted-foreground text-xs">{message}</p>
  </div>
);

/**
Headlines on a topic for chat replies: each with its site and when it came out, opening the article in a new tab, with a switch between the last 24 hours, week and month.
*/
export const NewsCard = ({
  state,
  topic,
  data,
  error: errorMessage = "The news search didn't answer. Try again in a moment.",
  loadRange,
  className,
}: {
  readonly state: NewsCardState;
  readonly topic?: string;
  readonly data?: NewsData;
  readonly error?: string;
  /**
  Loads another range when the reader switches it. Without it, the switch is hidden.
  */
  readonly loadRange?: (topic: string, range: NewsRange) => Promise<NewsData>;
  readonly className?: string;
}) => {
  const [override, setOverride] = useState<NewsData | null>(null);
  const [pending, setPending] = useState<NewsRange | null>(null);
  const [rangeError, setRangeError] = useState<string | null>(null);

  if (state === "error") {
    return (
      <NewsError topic={topic} message={errorMessage} className={className} />
    );
  }
  const shown = override ?? data;
  if (state !== "ready" || !shown) {
    return (
      <NewsCardSkeleton
        topic={topic}
        streaming={state === "streaming"}
        className={className}
      />
    );
  }

  const selectRange = async (range: NewsRange) => {
    if (!loadRange || range === shown.range) {
      return;
    }
    setPending(range);
    setRangeError(null);
    let next: NewsData | null = null;
    let message = "Couldn't load that range.";
    try {
      next = await loadRange(shown.topic, range);
    } catch (error) {
      message = Error.isError(error) ? error.message : message;
    }
    setPending(null);
    if (next) {
      setOverride(next);
    } else {
      setRangeError(message);
    }
  };

  return (
    <section
      aria-label={summarizeNews(shown)}
      aria-busy={pending !== null}
      className={cn(CARD_FRAME, className)}
    >
      <Header topic={shown.topic}>
        {loadRange ? (
          <RangeSwitch range={pending ?? shown.range} onSelect={selectRange} />
        ) : null}
      </Header>
      {rangeError ? (
        <p role="alert" className="text-muted-foreground text-xs">
          {rangeError}
        </p>
      ) : null}
      <ol
        className={cn(
          "flex flex-col transition-opacity duration-150",
          pending && "opacity-40"
        )}
      >
        {shown.headlines.map((headline) => (
          <HeadlineRow key={headline.url} headline={headline} />
        ))}
      </ol>
    </section>
  );
};
