import { z } from "zod";
import { FILE_STATUSES } from "@/features/file-tree/file-tree-schema";

export const fileTreeCatalogEntry = {
  description:
    "A file tree: a project's folders and files, the way an editor's sidebar shows them, with the files a change touches marked added, modified, renamed or deleted. Use it for every question whose answer is a folder structure: how a framework's project is laid out (Next.js, FastAPI, Rails, a monorepo), a good structure for a new project, where a file goes, or which files a change touches. Answer from what you know, without searching, and never draw a tree as text. List the files that matter and enough of their neighbors to place them, not every file. When the reply also changes or writes code, show the tree first and the Diff or Code block cards after it, in a CardGroup.",
  props: z.object({
    entries: z
      .array(
        z.object({
          note: z
            .string()
            .nullable()
            .describe(
              "A short phrase on what the file is for or what changes in it, like 'the sign-in page', 'serves /blog/:slug' or 'adds the provider', under ten words. Null for files that explain themselves, like package.json."
            ),
          path: z
            .string()
            .describe(
              "The path from the project root, like app/layout.tsx. End it with a slash for an empty folder. Parent folders appear on their own."
            ),
          status: z
            .enum(FILE_STATUSES)
            .nullable()
            .describe(
              "How the change touches the file. Null for a file it leaves alone, and for every file when you only show the layout."
            ),
        })
      )
      .describe("The files, one per entry, in any order."),
    root: z
      .string()
      .nullable()
      .describe(
        "The name of the project folder that holds every path, like my-app. Never a folder that starts the paths (app/... means the root is above app). Null when it doesn't matter."
      ),
  }),
};
