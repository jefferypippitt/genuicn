import { z } from "zod";

/*
The props sort into the order the model should write them: the error, the frames, then the code that failed and the fix, so the card fills in from the top as it streams.
*/
export const stackTraceCatalogEntry = {
  description:
    "A stack trace: an error, the calls that led to it, the line that failed and a likely fix. Use it whenever the user pastes an error or a stack trace, or asks why their code throws or crashes, in any language. Copy the error and frames from what they gave you; don't invent frames they didn't show. When the fix changes code they gave you, put a Diff card after this one in a CardGroup.",
  props: z.object({
    error: z
      .string()
      .describe(
        "The error's first line exactly as printed, type first, like \"TypeError: Cannot read properties of undefined (reading 'map')\" or \"KeyError: 'user_id'\"."
      ),
    frames: z
      .array(
        z.object({
          column: z
            .number()
            .nullable()
            .describe("The column, when the trace gives one. Null otherwise."),
          file: z
            .string()
            .describe(
              "The file path as the trace prints it, like app/page.tsx, node_modules/react-dom/cjs/react-dom.development.js or /usr/lib/python3.12/json/decoder.py."
            ),
          function: z
            .string()
            .nullable()
            .describe(
              "The function or method, like UserList or Array.map. Null for anonymous or top-level code."
            ),
          line: z
            .number()
            .nullable()
            .describe("The line number. Null when the trace has none."),
        })
      )
      .describe(
        "The calls, in the order the trace prints them (the card puts the newest first itself). Keep the library frames; the card folds them."
      ),
    language: z
      .string()
      .nullable()
      .describe(
        "The language, like typescript, python, go or java. Null to go by the failing file's name."
      ),
    source: z
      .object({
        code: z
          .string()
          .describe(
            "A few lines of the file around the failing line, copied exactly from code the user gave you. No Markdown fences."
          ),
        firstLine: z
          .number()
          .nullable()
          .describe(
            "The line number in the file where `code` starts, so the failing line lines up. Null for 1."
          ),
      })
      .nullable()
      .describe(
        "The code around the failing line, from the first frame in the user's own files. Null when the user didn't share that file's code; never make it up."
      ),
    suggestedFix: z
      .string()
      .describe(
        "The likely cause and fix in one or two plain sentences. Put names and short code in backticks, like `items ?? []`."
      ),
  }),
};
