import { describe, expect, it } from "vitest";
import {
  buildTree,
  changeSummary,
  compact,
  treeText,
} from "@/features/file-tree/file-tree-schema";

const ENTRIES = [
  { note: null, path: "app/page.tsx", status: "modified" as const },
  {
    note: "the sign-in page",
    path: "app/(auth)/login/page.tsx",
    status: "added" as const,
  },
  { note: null, path: "./package.json", status: null },
  { note: null, path: "lib/auth.ts", status: "added" as const },
  { note: null, path: "public/", status: null },
];

describe(buildTree, () => {
  it("puts folders before files, each by name", () => {
    expect(buildTree(ENTRIES).map((node) => node.name)).toStrictEqual([
      "app",
      "lib",
      "public",
      "package.json",
    ]);
  });

  it("counts the changed files under each folder", () => {
    const [app] = buildTree(ENTRIES);

    expect(app.changed).toBe(2);
  });

  it("keeps an empty folder marked with a trailing slash", () => {
    const publicFolder = buildTree(ENTRIES).find(
      (node) => node.name === "public"
    );

    expect(publicFolder?.isFolder).toBeTruthy();
  });
});

describe(compact, () => {
  it("joins a chain of single folders into one row", () => {
    const [app] = buildTree(ENTRIES);
    const auth = app.children.find((node) => node.name === "(auth)");

    expect(auth && compact(auth).name).toBe("(auth)/login");
  });
});

describe(changeSummary, () => {
  it("counts each kind of change", () => {
    expect(changeSummary(buildTree(ENTRIES))).toStrictEqual([
      "2 added",
      "1 modified",
    ]);
  });
});

describe(treeText, () => {
  it("prints the tree the way the tree command does", () => {
    expect(
      treeText("my-app", buildTree([{ path: "a/b.ts" }, { path: "c.ts" }]))
    ).toBe("my-app/\n├── a/\n│   └── b.ts\n└── c.ts");
  });
});
