import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import aiRun from "@/content/recordings/news-ai.json";
import starshipRun from "@/content/recordings/news-starship.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A card with the latest headlines on a topic, each with its site and when it came out, and a switch for the last 24 hours, week or month.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "News · genuicn",
};

const STEPS = [
  [
    "Search.",
    "One Parallel web search for pages about the topic dated inside the range, only on a list of about 100 established outlets (wire services, major papers and broadcasters, and leading business, tech, science, sports and entertainment sites) and government sites.",
  ],
  [
    "Pick.",
    "A small model reads the results and keeps single articles about the topic. It drops tag pages, index pages and pages off the topic. It checks each date against the article's text, because search dates are often the day a page was crawled, and keeps one article per story.",
  ],
  [
    "Check.",
    "The route keeps only picks that match a search result from a listed site and fall inside the range. It allows at most two from one site and six in all, newest first. The model never writes a link.",
  ],
] as const;

const STATES = [
  [
    "Streaming.",
    "The model is still writing the card. The topic appears as soon as the model writes it.",
  ],
  [
    "Loading.",
    "The model has finished the card. The card is waiting for the headlines, which takes a few seconds.",
  ],
  [
    "Ready.",
    "The card shows up to six headlines, each opening the article in a new tab. The range switch loads that range's headlines.",
  ],
  [
    "Error.",
    "The search found no recent articles on the topic, or it didn't answer.",
  ],
] as const;

const RUNS = [
  { label: "SpaceX Starship", recording: starshipRun as ChatRecording },
  { label: "AI today", recording: aiRun as ChatRecording },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { newsCatalogEntry } from "@/features/news/news-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    NewsCard: newsCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import { LiveNewsCard } from "@/features/news/components/live-news-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    NewsCard: ({ props, loading }) => (
      <LiveNewsCard
        topic={props.topic || undefined}
        range={props.range ?? "week"}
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

export default function NewsDocument() {
  return (
    <DocPage
      title="News"
      href="/docs/news"
      description={DESCRIPTION}
      install={{
        card: "news",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Ask what's happening with something…"
        />
      </DocSection>

      <DocSection title="Every headline comes from a real article">
        <p>
          The chat&apos;s model only writes the topic and the range. The
          card&apos;s API route finds the headlines in three steps.
        </p>
        <List items={STEPS} />
      </DocSection>

      <DocSection title="The card has four states">
        <p>
          The state depends on how much of the card the model has written and
          whether the headlines have arrived.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
