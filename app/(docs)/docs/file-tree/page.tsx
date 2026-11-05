import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import aboutRun from "@/content/recordings/file-tree-about.json";
import nextRun from "@/content/recordings/file-tree-nextjs.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A project's folders and files, the way an editor's sidebar shows them, with the files a change touches marked added, modified, renamed, or deleted.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "File tree · genuicn",
};

const STATES = [
  [
    "Streaming.",
    "The model lists one path at a time, and the tree grows as each one arrives, with its folders filled in.",
  ],
  [
    "Ready.",
    "The header counts the files added, modified, renamed, and deleted. Folders open and close, and a closed folder says how many changed files it holds. The copy button copies the tree as text, the way the tree command prints it.",
  ],
] as const;

// The Next.js run was recorded live, then checked against the Next 16 docs in
// node_modules/next/dist/docs (project structure): the model's middleware.ts is
// proxy.ts there, and global-error and a private _components folder were added.
const RUNS = [
  {
    label: "A Next.js App Router project",
    recording: nextRun as ChatRecording,
  },
  {
    label: "A new page, with a diff and code",
    recording: aboutRun as ChatRecording,
  },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { fileTreeCatalogEntry } from "@/features/file-tree/file-tree-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    FileTreeCard: fileTreeCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import FileTreeCard from "@/features/file-tree/components/file-tree-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    FileTreeCard: ({ props, loading }) => (
      <FileTreeCard
        entries={props.entries}
        root={props.root}
        streaming={loading}
      />
    ),
  },
});`;
/* eslint-enable unicorn/no-incorrect-template-string-interpolation */

const List = ({
  items,
}: {
  readonly items: readonly (readonly [string, string])[];
}) => (
  <ul className="flex list-disc flex-col gap-1 pl-5">
    {items.map(([name, detail]) => (
      <li key={name}>
        <span style={{ fontVariationSettings: fontWeights.semibold }}>
          {name}
        </span>{" "}
        {detail}
      </li>
    ))}
  </ul>
);

export default function FileTreeDocument() {
  return (
    <DocPage
      title="File tree"
      href="/docs/file-tree"
      description={DESCRIPTION}
      install={{
        card: "file-tree",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Ask how a project is laid out…"
        />
      </DocSection>

      <DocSection title="The card has two states">
        <p>
          The model writes flat paths, and the card builds the folders from
          them. The state depends on whether the model has finished writing.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
