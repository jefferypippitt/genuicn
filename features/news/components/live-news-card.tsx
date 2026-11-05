"use client";

import { useEffect, useState } from "react";
import { NewsCard } from "@/features/news/components/news-card";
import { loadNews } from "@/features/news/news-requests";
import type { NewsData, NewsRange } from "@/features/news/news-schema";

/**
What came back for one topic and range. A result for different props reads as still loading, so a new topic never flashes the old one.
*/
type Result =
  | { key: string; status: "ready"; data: NewsData }
  | { key: string; status: "error"; message: string };

export function LiveNewsCard({
  topic,
  range = "week",
  streaming = false,
  className,
}: {
  readonly topic?: string;
  readonly range?: NewsRange;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const key = `${topic}:${range}`;

  useEffect(() => {
    let isCancelled = false;
    const run = async (subject: string) => {
      let next: Result;
      try {
        next = { data: await loadNews(subject, range), key, status: "ready" };
      } catch (error) {
        next = {
          key,
          message: Error.isError(error) ? error.message : "News failed.",
          status: "error",
        };
      }
      if (!isCancelled) {
        setResult(next);
      }
    };
    if (!streaming && topic) {
      run(topic);
    }
    return () => {
      isCancelled = true;
    };
  }, [key, topic, range, streaming]);

  if (streaming || !topic) {
    return <NewsCard state="streaming" topic={topic} className={className} />;
  }
  const current = result?.key === key ? result : null;
  if (current?.status === "ready") {
    return (
      <NewsCard
        state="ready"
        data={current.data}
        loadRange={loadNews}
        className={className}
      />
    );
  }
  if (current?.status === "error") {
    return (
      <NewsCard
        state="error"
        topic={topic}
        error={current.message}
        className={className}
      />
    );
  }
  return <NewsCard state="loading" topic={topic} className={className} />;
}
