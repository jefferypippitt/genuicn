import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import pythonRun from "@/content/recordings/stack-trace-python.json";
import reactRun from "@/content/recordings/stack-trace-react.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A card for an error you paste: the line that failed, the calls that led to it with library code folded away, and a likely fix.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "Stack trace · genuicn",
};

const STATES = [
  [
    "Streaming.",
    "The model writes the error, then the calls newest first, then the code around the failing line and the fix. Each part appears as the model writes it.",
  ],
  [
    "Ready.",
    "The failing line is highlighted for its language and marked in red, along with the first call in your own code. Runs of library calls fold into a row you can open. The copy button copies the whole trace.",
  ],
] as const;

const RUNS = [
  { label: "A React crash, with a fix", recording: reactRun as ChatRecording },
  { label: "A Python KeyError", recording: pythonRun as ChatRecording },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { stackTraceCatalogEntry } from "@/features/stack-trace/stack-trace-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    StackTraceCard: stackTraceCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import StackTraceCard from "@/features/stack-trace/components/stack-trace-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    StackTraceCard: ({ props, loading }) => (
      <StackTraceCard
        error={props.error}
        frames={props.frames}
        language={props.language}
        source={props.source}
        suggestedFix={props.suggestedFix}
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

export default function StackTraceDocument() {
  return (
    <DocPage
      title="Stack trace"
      href="/docs/stack-trace"
      description={DESCRIPTION}
      install={{
        card: "stack-trace",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Paste an error and its stack trace…"
        />
      </DocSection>

      <DocSection title="The card has two states">
        <p>
          The model reads the error you paste, so there is nothing to load. It
          shows the code around the failing line only when you shared that file;
          it never makes it up. The state depends on whether the model has
          finished writing.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
