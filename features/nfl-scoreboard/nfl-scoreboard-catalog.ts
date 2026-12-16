import { z } from "zod";

export const nflScoreboardCatalogEntry = {
  description:
    "A live NFL scoreboard for one team's game: both teams, their records, the score, the quarter and clock or final, and a table of each quarter played so far. Before kickoff it shows the start time. It fetches its own data and keeps a live game's score current. Use it whenever the user asks for an NFL football score, a quarter's score, how an NFL team's game is going, who won, or when an NFL team plays next. Use only for NFL teams (never NBA). Send the team's full name. When the user names a day (\"last night\", \"last Sunday\", \"December 13\"), set date to that day as YYYY-MM-DD, worked out from today's date; otherwise date is null and the card shows the team's current game, today's or the closest one to now.",
  props: z.object({
    date: z
      .string()
      .nullable()
      .describe(
        'The game\'s date as YYYY-MM-DD, worked out from today\'s date whenever the user names a day ("last night", "last Sunday", "December 13"). Null when they name no day: the card shows the team\'s current game, today\'s or the closest one to now.'
      ),
    team: z
      .string()
      .describe(
        'The NFL team\'s full name, e.g. "Kansas City Chiefs". Use one of the two teams when the user names a matchup.'
      ),
  }),
};
