"use client";

import { useEffect, useState } from "react";
import NflScoreboardCard from "@/features/nfl-scoreboard/components/nfl-scoreboard-card";
import {
  isPrimedNflScoreboard,
  loadNflScoreboard,
} from "@/features/nfl-scoreboard/nfl-scoreboard-requests";
import { errorMessage } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";
import type { NflScoreboardData } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";

const POLL_MS = 30_000;

function nextPoll(count: number) {
  return count + 1;
}

type Result =
  | { key: string; status: "ready"; data: NflScoreboardData; isSaved: boolean }
  | { key: string; status: "error"; message: string };

export default function LiveNflScoreboardCard({
  team,
  date = null,
  streaming = false,
  className,
}: {
  readonly team?: string;
  readonly date?: string | null;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const [poll, setPoll] = useState(0);
  const key = `${team}:${date}`;

  useEffect(() => {
    let isCancelled = false;
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    const run = async (name: string) => {
      let next: Result;
      try {
        next = {
          data: await loadNflScoreboard({ date, team: name }),
          isSaved: isPrimedNflScoreboard({ date, team: name }),
          key,
          status: "ready",
        };
      } catch (error) {
        next = {
          key,
          message: errorMessage(error, "Score lookup failed."),
          status: "error",
        };
      }
      if (isCancelled) {
        return;
      }
      setResult(next);
      const isLive =
        next.status === "ready" && next.data.state === "in" && !next.isSaved;
      if (isLive) {
        pollTimer = setTimeout(() => setPoll(nextPoll), POLL_MS);
      }
    };
    if (!streaming && team) {
      run(team);
    }
    return () => {
      isCancelled = true;
      clearTimeout(pollTimer);
    };
  }, [team, date, key, streaming, poll]);

  if (streaming || !team) {
    return (
      <NflScoreboardCard state="streaming" team={team} className={className} />
    );
  }
  const current = result?.key === key ? result : null;
  if (current?.status === "ready") {
    return (
      <NflScoreboardCard
        state="ready"
        data={current.data}
        className={className}
      />
    );
  }
  if (current?.status === "error") {
    return (
      <NflScoreboardCard
        state="error"
        team={team}
        error={current.message}
        className={className}
      />
    );
  }
  return (
    <NflScoreboardCard state="loading" team={team} className={className} />
  );
}
