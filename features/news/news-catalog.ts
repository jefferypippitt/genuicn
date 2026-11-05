import { z } from "zod";
import { NEWS_RANGES } from "@/features/news/news-schema";

export const newsCatalogEntry = {
  description:
    "A live news card: the latest headlines on a topic, each with its source and when it came out, with a switch between the last 24 hours, week and month. It searches the web itself. Use it whenever the user wants news or what's happening: 'news about SpaceX', 'what's going on with Nvidia', 'latest on the election', 'any updates on the Fed', 'what happened in tech today'. Prefer it over a web search answer when the question is about recent events rather than a fact. Never write the headlines yourself.",
  props: z.object({
    range: z
      .enum(NEWS_RANGES)
      .nullable()
      .describe(
        "day for today or the last 24 hours, month for the past few weeks, week otherwise. Null for week."
      ),
    topic: z
      .string()
      .describe(
        "What the news is about, as a short search phrase, like 'SpaceX Starship' or 'Federal Reserve interest rates'."
      ),
  }),
};
