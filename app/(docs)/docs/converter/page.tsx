import { DocPage, DocSection } from "@/components/docs/doc-page";
import { ChatPlayground } from "@/components/docs/chat-playground";
import currencyRun from "@/content/recordings/converter-currency.json";
import kitchenRun from "@/content/recordings/converter-kitchen.json";
import milesRun from "@/content/recordings/converter-miles.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A card that converts an amount between units, or between currencies at today's exchange rate, with fields you can change and a swap button.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "Converter · genuicn",
};

const KINDS = [
  ["Length.", "mm, cm, m, km, in, ft, yd, mi and nautical miles."],
  ["Weight.", "mg, g, kg, metric tons, oz, lb, stone and US tons."],
  [
    "Volume.",
    "mL, L, cubic meters, and the kitchen measures: tsp, tbsp, fl oz, cups, pints, quarts, and US and imperial gallons.",
  ],
  ["Temperature.", "°C, °F and kelvin."],
  ["Speed.", "m/s, km/h, mph and knots."],
  ["Area.", "cm², m², km², hectares, acres, ft² and mi²."],
  ["Data.", "Bits and bytes, in decimal (KB, MB) and binary (KiB, MiB) steps."],
  ["Time.", "Milliseconds up to years."],
  [
    "Currency.",
    "The 30 currencies the European Central Bank publishes a daily reference rate for, from Frankfurter. The card shows the rate's date and how it moved over the last 30 days.",
  ],
] as const;

const STATES = [
  [
    "Streaming.",
    "The model is still writing the card. The card waits until it knows what to convert from and to.",
  ],
  [
    "Loading.",
    "Only for currencies: the card is waiting for the rate. Units are worked out in the card, so they never wait.",
  ],
  [
    "Ready.",
    "The card shows the amount and the result. Changing the amount, either unit or currency, or pressing swap updates the result at once. Swapping two currencies inverts the rate it already has instead of asking again.",
  ],
  [
    "Can't convert.",
    "The two sides measure different things (miles and kilograms), a unit isn't one the card knows, or a currency has no ECB rate. The card says which.",
  ],
] as const;

const RUNS = [
  { label: "Miles to km", recording: milesRun as ChatRecording },
  { label: "Dollars to euros", recording: currencyRun as ChatRecording },
  { label: "A recipe, two cards", recording: kitchenRun as ChatRecording },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { defineCatalog } from "@json-render/core";
import { schema } from "@json-render/react/schema";
import { cardGroupCatalogEntry } from "@/features/chat/components/card-group";
import { converterCatalogEntry } from "@/features/converter/converter-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    ConverterCard: converterCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { defineRegistry } from "@json-render/react";
import { catalog } from "@/features/chat/chat-catalog";
import { CardGroup } from "@/features/chat/components/card-group";
import ConverterCard from "@/features/converter/components/converter-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    ConverterCard: ({ props, loading }) => (
      <ConverterCard
        amount={props.amount}
        from={props.from}
        to={props.to}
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

export default function ConverterDocument() {
  return (
    <DocPage
      title="Converter"
      href="/docs/converter"
      description={DESCRIPTION}
      install={{
        card: "converter",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Ask to convert something…"
        />
      </DocSection>

      <DocSection title="It converts eight kinds of units and 30 currencies">
        <p>
          The model only names the amount and the two units. The card does the
          math with exact factors, so the number is never one the model guessed.
        </p>
        <List items={KINDS} />
      </DocSection>

      <DocSection title="The card has four states">
        <p>
          The state depends on how much of the card the model has written, and
          for currencies, whether the rate has arrived.
        </p>
        <List items={STATES} />
      </DocSection>
    </DocPage>
  );
}
