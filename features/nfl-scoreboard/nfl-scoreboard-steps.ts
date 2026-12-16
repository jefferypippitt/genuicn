import { listOf } from "@/features/chat/lookup";
import { loadNflScoreboard } from "@/features/nfl-scoreboard/nfl-scoreboard-requests";
import { normalizeTeam } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";
import type { CardLookup } from "@/features/chat/lookup";

function propertiesOf(properties: Record<string, unknown>) {
  return {
    date: typeof properties.date === "string" ? properties.date : null,
    team: typeof properties.team === "string" ? properties.team : "",
  };
}

export const nflScoreboardLookup: CardLookup = {
  intent: (teams) =>
    teams.length === 1
      ? `The score of the ${teams[0]} game`
      : `Scores for the ${listOf(teams)}`,
  load: (properties) => loadNflScoreboard(propertiesOf(properties)),
  sources: () => [
    {
      href: "https://www.espn.com/nfl/scoreboard",
      label: "espn.com/nfl/scoreboard",
    },
  ],
  subject: (properties) => normalizeTeam(propertiesOf(properties).team),
};
