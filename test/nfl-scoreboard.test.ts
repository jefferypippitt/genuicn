import { describe, expect, it } from "vitest";
import {
  gameDayLabel,
  isGameDate,
  isSuperBowlNote,
  normalizeTeam,
  periodLabels,
  summarizeNflScoreboard,
} from "@/features/nfl-scoreboard/nfl-scoreboard-schema";
import type { NflScoreboardData } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";

const SAMPLE_GAME: NflScoreboardData = {
  asOf: Date.parse("2026-02-09T03:00:00Z"),
  away: {
    abbreviation: "SEA",
    isWinner: true,
    logo: null,
    logoDark: null,
    name: "Seattle Seahawks",
    periods: [3, 6, 3, 17],
    record: "14-3",
    score: 29,
    shortName: "Seahawks",
  },
  broadcast: "NBC",
  home: {
    abbreviation: "NE",
    isWinner: false,
    logo: null,
    logoDark: null,
    name: "New England Patriots",
    periods: [0, 0, 0, 13],
    record: "14-3",
    score: 13,
    shortName: "Patriots",
  },
  series: {
    awayWins: 1,
    game: null,
    homeWins: 0,
    isComplete: true,
    isFinals: true,
    length: 1,
    summary: "Super Bowl LX",
  },
  stage: "Super Bowl LX",
  startsAt: Date.parse("2026-02-08T23:30:00Z"),
  state: "post",
  status: "Final",
  venue: "Levi's Stadium",
};

describe(normalizeTeam, () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeTeam("  Kansas   City   Chiefs  ")).toBe(
      "Kansas City Chiefs"
    );
  });

  it("returns null for blank strings", () => {
    expect(normalizeTeam(" ".repeat(3))).toBeNull();
  });
});

describe(isGameDate, () => {
  it("accepts real calendar dates", () => {
    expect(isGameDate("2026-12-13")).toBeTruthy();
  });

  it("rejects invalid dates and formats", () => {
    expect(isGameDate("2026-02-30")).toBeFalsy();
    expect(isGameDate("12/13/2026")).toBeFalsy();
  });
});

describe(periodLabels, () => {
  it("labels four regulation quarters", () => {
    expect(periodLabels(4)).toStrictEqual(["1", "2", "3", "4"]);
  });

  it("labels overtime periods after the fourth quarter", () => {
    expect(periodLabels(5)).toStrictEqual(["1", "2", "3", "4", "OT"]);
    expect(periodLabels(6)).toStrictEqual(["1", "2", "3", "4", "OT", "2OT"]);
  });
});

describe(isSuperBowlNote, () => {
  it("matches Super Bowl notes", () => {
    expect(isSuperBowlNote("Super Bowl LX")).toBeTruthy();
    expect(isSuperBowlNote("  super bowl lxi  ")).toBeTruthy();
  });

  it("rejects other playoff notes and empty values", () => {
    expect(isSuperBowlNote("AFC Championship")).toBeFalsy();
    expect(isSuperBowlNote(null)).toBeFalsy();
  });
});

describe(gameDayLabel, () => {
  it("reads the same US Eastern day as Today", () => {
    expect(gameDayLabel(SAMPLE_GAME)).toBe("Today");
  });

  it("formats older dates in US Eastern time", () => {
    expect(
      gameDayLabel({
        ...SAMPLE_GAME,
        asOf: Date.parse("2026-12-16T18:00:00Z"),
      })
    ).toBe("Sun, Feb 8");
  });
});

describe(summarizeNflScoreboard, () => {
  it("summarizes a final game", () => {
    expect(summarizeNflScoreboard(SAMPLE_GAME)).toBe(
      "Seattle Seahawks at New England Patriots: Final, Seahawks 29, Patriots 13."
    );
  });

  it("summarizes an upcoming game", () => {
    expect(
      summarizeNflScoreboard({
        ...SAMPLE_GAME,
        state: "pre",
        status: "12/17 - 8:15 PM EST",
      })
    ).toBe("Seattle Seahawks at New England Patriots, 12/17 - 8:15 PM EST.");
  });
});
