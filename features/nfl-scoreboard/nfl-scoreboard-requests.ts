import { normalizeTeam } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";
import type { NflScoreboardData } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";

const sharedNflScoreboardRequests = new Map<
  string,
  { expiresAt: number; scoreboard: Promise<NflScoreboardData> }
>();
const REUSE_MS = 20_000;

/**
Which game a card asks for.
*/
export interface NflScoreboardRequest {
  readonly team: string;
  readonly date?: string | null;
}

function nflScoreboardKey(request: NflScoreboardRequest) {
  const name = (normalizeTeam(request.team) ?? request.team).toLowerCase();
  const day = request.date ?? "current";
  return `${name}:${day}`;
}

async function fetchNflScoreboard({ team, date }: NflScoreboardRequest) {
  const parameters = new URLSearchParams({ team });
  if (date) {
    parameters.set("date", date);
  }
  const response = await fetch(`/api/nfl-scoreboard?${parameters}`);
  const body = (await response.json()) as NflScoreboardData | { error: string };
  if (!response.ok || "error" in body) {
    throw new Error(
      "error" in body ? body.error : `Score request failed: ${response.status}`
    );
  }
  return body;
}

async function requestNflScoreboard(
  key: string,
  request: NflScoreboardRequest
) {
  try {
    return await fetchNflScoreboard(request);
  } catch (error) {
    sharedNflScoreboardRequests.delete(key);
    throw error;
  }
}

export function loadNflScoreboard(request: NflScoreboardRequest) {
  const key = nflScoreboardKey(request);
  const hit = sharedNflScoreboardRequests.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.scoreboard;
  }
  const scoreboard = requestNflScoreboard(key, request);
  sharedNflScoreboardRequests.set(key, {
    expiresAt: Date.now() + REUSE_MS,
    scoreboard,
  });
  return scoreboard;
}

export function primeNflScoreboard(
  request: NflScoreboardRequest,
  data: NflScoreboardData
) {
  sharedNflScoreboardRequests.set(nflScoreboardKey(request), {
    expiresAt: Infinity,
    scoreboard: Promise.resolve(data),
  });
}

/**
True while the saved score for these props is a recording's, which never goes stale: the card doesn't poll it.
*/
export function isPrimedNflScoreboard(request: NflScoreboardRequest) {
  return (
    sharedNflScoreboardRequests.get(nflScoreboardKey(request))?.expiresAt ===
    Infinity
  );
}
