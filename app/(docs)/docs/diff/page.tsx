import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import asyncRun from "@/content/recordings/diff-async.json";
import pythonRun from "@/content/recordings/diff-python.json";
import aboutRun from "@/content/recordings/file-tree-about.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A card for a change to one file: the lines added and removed, with the changed words marked and the unchanged code folded away.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "Diff · genuicn",
};

const STATES = [
  [
    "Streaming.",
    "The model writes the code as it is, then as it should be. The old code shows faded first, and the new version writes over it line by line, with each change marked as it lands.",
  ],
  [
    "Ready.",
    "Both versions are highlighted for their language, the header counts the lines added and removed, and unchanged code more than three lines from a change folds into a row you can open. The copy button copies the new version.",
  ],
] as const;

const RUNS = [
  { label: "Promises to async/await", recording: asyncRun as ChatRecording },
  { label: "Fix a Python bug", recording: pythonRun as ChatRecording },
  {
    label: "A new page, with a file tree",
    recording: aboutRun as ChatRecording,
  },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { diffCatalogEntry } from "@/features/diff/diff-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    DiffCard: diffCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import DiffCard from "@/features/diff/components/diff-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    DiffCard: ({ props, loading }) => (
      <DiffCard
        filename={props.filename}
        firstLine={props.firstLine}
        language={props.language}
        original={props.original}
        updated={props.updated}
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

export default function DiffDocument() {
  return (
    <DocPage
      title="Diff"
      href="/docs/diff"
      description={DESCRIPTION}
      install={{
        card: "diff",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Paste some code and ask for a change…"
        />
      </DocSection>

      <DocSection title="The card has two states">
        <p>
          The model writes the code before and after the change, and the card
          works out the diff itself, so line numbers and counts are always
          right. The state depends on whether the model has finished writing.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
