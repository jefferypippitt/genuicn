import { ChatPlayground } from "@/components/docs/chat-playground";
import { DocPage, DocSection } from "@/components/docs/doc-page";
import carbonaraRun from "@/content/recordings/recipe-carbonara.json";
import pancakesRun from "@/content/recordings/recipe-pancakes.json";
import { fontWeights } from "@/lib/font-weight";
import type { ChatRecording } from "@/lib/docs/chat-recording";
import type { Metadata } from "next";

const DESCRIPTION =
  "A live recipe card that searches the web in real time with Parallel, extracts a real recipe page, and presents checkable scaled ingredients, a step-by-step cooking mode with timers, and per-serving nutrition facts in compact tabs.";

export const metadata: Metadata = {
  description: DESCRIPTION,
  title: "Recipe · genuicn",
};

const RUNS = [
  {
    label: "How do I make classic spaghetti carbonara?",
    recording: carbonaraRun as ChatRecording,
  },
  {
    label: "Give me a fluffy buttermilk pancake recipe for 2",
    recording: pancakesRun as ChatRecording,
  },
];

/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- a code sample: its {children} and {loading} are JSX, not template slots */
const USAGE = `// features/chat/chat-catalog.ts: the cards the model may show
import { recipeCatalogEntry } from "@/features/recipe/recipe-catalog";

export const catalog = defineCatalog(schema, {
  actions: {},
  components: {
    CardGroup: cardGroupCatalogEntry, // several cards in one reply
    RecipeCard: recipeCatalogEntry,
  },
});

// features/chat/chat-registry.tsx: how each card renders
import { LiveRecipeCard } from "@/features/recipe/components/live-recipe-card";

export const { registry } = defineRegistry(catalog, {
  components: {
    CardGroup: ({ children }) => <CardGroup>{children}</CardGroup>,
    RecipeCard: ({ props, loading }) => (
      <LiveRecipeCard
        dish={props.dish || undefined}
        servings={props.servings}
        streaming={loading}
      />
    ),
  },
});`;
/* eslint-enable unicorn/no-incorrect-template-string-interpolation */

const STATES = [
  [
    "Streaming.",
    "The model is still writing the card's props. The dish name appears as soon as the model writes it.",
  ],
  [
    "Loading.",
    "The model has finished the card. The card is searching the web with Parallel and extracting a real recipe page while skeleton rows hold the card's height.",
  ],
  [
    "Ready.",
    "Compact tabs switch between checkable ingredients (with a servings stepper that scales every quantity), Steps (step-by-step cooking mode with built-in timers, plus an All list toggle), and per-serving Nutrition facts, with a link back to the recipe source.",
  ],
  [
    "Error.",
    "No recipe page matched the dish, or Parallel or the AI Gateway did not respond.",
  ],
] as const;

function renderState([name, detail]: (typeof STATES)[number]) {
  return (
    <li key={name}>
      <span style={{ fontVariationSettings: fontWeights.semibold }}>
        {name}
      </span>{" "}
      {detail}
    </li>
  );
}

export default function RecipePage() {
  return (
    <DocPage
      title="Recipe"
      href="/docs/recipe"
      description={DESCRIPTION}
      install={{
        card: "recipe",
        note: "Copy one prompt for your coding agent. It says how to install the card, how to turn it on in the chat, and which props the model writes.",
      }}
    >
      <DocSection title="Playground">
        <ChatPlayground
          runs={RUNS}
          code={USAGE}
          placeholder="Ask for any recipe, or specify a serving count…"
        />
      </DocSection>

      <DocSection title="The card has four states">
        <p>
          The state depends on how much of the card the model has written and
          whether the live recipe search has finished.
        </p>
        <ul className="flex list-disc flex-col gap-1 pl-5">
          {STATES.map(renderState)}
        </ul>
      </DocSection>
    </DocPage>
  );
}
