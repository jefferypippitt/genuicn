import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import chiefsRun from "@/content/recordings/nfl-scoreboard-chiefs.json";
import dateRun from "@/content/recordings/nfl-scoreboard-date.json";
import multiRun from "@/content/recordings/nfl-scoreboard-multi.json";
import { fontWeights } from "@/lib/font-weight";
import GameGallery from "./game-gallery";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A card that shows the live score of one NFL game, with both teams, their records, the quarter and clock, and the score of each quarter so far.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "NFL scoreboard · genuicn",
};

const STATES = [
  [
    "Streaming.",
    "The model is still writing the card. The team appears as soon as the model writes it.",
  ],
  [
    "Loading.",
    "The model has finished the card. The card is waiting for the score from ESPN.",
  ],
  [
    "Ready.",
    "The card shows both teams, their records, the score, the game status, the part of the season, and a table with the score of each quarter so far. Before kickoff, the card shows the start time instead. During a game, a red dot shows that the game is live, and the card gets the score again every 30 seconds.",
  ],
  [
    "Error.",
    "ESPN has no NFL team with that name, the team has no game on that date, or ESPN did not respond.",
  ],
] as const;

const RUNS = [
  { label: "Chiefs", recording: chiefsRun as ChatRecording },
  { label: "Chiefs, December 13", recording: dateRun as ChatRecording },
  { label: "Three teams", recording: multiRun as ChatRecording },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { nflScoreboardCatalogEntry } from "@/features/nfl-scoreboard/nfl-scoreboard-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    NflScoreboardCard: nflScoreboardCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import LiveNflScoreboardCard from "@/features/nfl-scoreboard/components/live-nfl-scoreboard-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    NflScoreboardCard: ({ props, loading }) => (
      <LiveNflScoreboardCard
        team={props.team || undefined}
        date={props.date}
        streaming={loading}
      />
    ),
  },
});

// app/chat/page.tsx: the page composes, Chat is the client leaf
import { Chat } from "@/features/chat/components/chat";

export default function ChatPage() {
  return (
    <main className="mx-auto flex h-svh w-full max-w-2xl flex-col">
      <Chat className="flex-1" />
    </main>
  );
}`;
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

export default function NflScoreboardDocument() {
  return (
    <DocPage
      title="NFL scoreboard"
      href="/docs/nfl-scoreboard"
      description={DESCRIPTION}
      install={{
        card: "nfl-scoreboard",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Ask about an NFL game…"
        />
      </DocSection>

      <DocSection title="The card shows the part of the season">
        <GameGallery />
      </DocSection>

      <DocSection title="The card has four states">
        <p>
          The state depends on how much of the card the model has written and
          whether the score has arrived.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
