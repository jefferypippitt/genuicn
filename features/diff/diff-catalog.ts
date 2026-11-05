import { z } from "zod";

/*
The props sort into the order the model should write them: the file, then the code as it is, then the code as it should be, so the card can draw the change as it streams.
*/
export const diffCatalogEntry = {
  description:
    "A diff: a change to one file, with the lines added and removed, the way a code review shows it. Use it whenever you change code the user gave you or a file they already have: fixing a bug, refactoring, renaming, adding a prop or an import. Write the relevant part of the file twice, as it is now (original) and as it should be (updated); the card works out what changed. One card per file (put several in a CardGroup). Brand-new files belong in the Code block card, and commands in the Terminal card.",
  props: z.object({
    filename: z
      .string()
      .describe(
        "The file the change is in, like app/page.tsx or src/utils/date.py. Make a fitting one up when the user didn't say."
      ),
    firstLine: z
      .number()
      .nullable()
      .describe(
        "The line number in the file where `original` starts, when you know it. Null for 1."
      ),
    language: z
      .string()
      .nullable()
      .describe(
        "The language for highlighting, like tsx, python or yaml. Null to go by the file name."
      ),
    original: z
      .string()
      .describe(
        "The part of the file you change, as it is now, copied exactly from what the user gave you (same indentation), with up to three unchanged lines around each change. No Markdown fences."
      ),
    updated: z
      .string()
      .describe(
        "The same part of the file after your change, complete and ready to paste. No Markdown fences."
      ),
  }),
};
