import areaChartWorldPopulation from "@/features/home/snapshot/area-chart-world-population.json";
import barChartLargestEconomies from "@/features/home/snapshot/bar-chart-largest-economies.json";
import candlestickNvda1m from "@/features/home/snapshot/candlestick-nvda-1m.json";
import cryptoBtcAll from "@/features/home/snapshot/crypto-btc-all.json";
import fileTreeNextjs from "@/features/home/snapshot/file-tree-nextjs.json";
import flightBa117 from "@/features/home/snapshot/flight-ba117.json";
import forecastAustin from "@/features/home/snapshot/forecast-austin.json";
import newsStarshipDay from "@/features/home/snapshot/news-starship-day.json";
import newsStarshipMonth from "@/features/home/snapshot/news-starship-month.json";
import newsStarshipWeek from "@/features/home/snapshot/news-starship-week.json";
import nflScoreboardSuperBowl from "@/features/home/snapshot/nfl-scoreboard-super-bowl.json";
import pieChartUsElectricity from "@/features/home/snapshot/pie-chart-us-electricity.json";
import quote1d from "@/features/home/snapshot/quote-nvda-1d.json";
import quote1m from "@/features/home/snapshot/quote-nvda-1m.json";
import quote1w from "@/features/home/snapshot/quote-nvda-1w.json";
import quote1y from "@/features/home/snapshot/quote-nvda-1y.json";
import radarChartAppleBanana from "@/features/home/snapshot/radar-chart-apple-banana.json";
import radialChartCaliforniaReservoirs from "@/features/home/snapshot/radial-chart-california-reservoirs.json";
import scoreboardFinalsGame5 from "@/features/home/snapshot/scoreboard-finals-game-5.json";
import weatherNewYork from "@/features/home/snapshot/weather-new-york.json";
import type { AreaChartData } from "@/features/area-chart/area-chart-schema";
import type { BarChartData } from "@/features/bar-chart/bar-chart-schema";
import type { CandlestickData } from "@/features/candlestick/candlestick-schema";
import type { CryptoData } from "@/features/crypto/crypto-schema";
import type { FileTreeEntry } from "@/features/file-tree/file-tree-schema";
import type { BoardingPassData } from "@/features/flights/flight-schema";
import type { ForecastData } from "@/features/forecast/forecast-schema";
import type { NewsData, NewsRange } from "@/features/news/news-schema";
import type { NflScoreboardData } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";
import type { PieChartData } from "@/features/pie-chart/pie-chart-schema";
import type { QuoteData, QuoteRange } from "@/features/quote/quote-schema";
import type { RadarChartData } from "@/features/radar-chart/radar-chart-schema";
import type { RadialChartData } from "@/features/radial-chart/radial-chart-schema";
import type { RecipeData } from "@/features/recipe/recipe-schema";
import type { ScoreboardData } from "@/features/scoreboard/scoreboard-schema";
import type {
  TerminalShell,
  TerminalStep,
} from "@/features/terminal/terminal-schema";
import type { WeatherData } from "@/features/weather/weather-schema";

export const GALLERY_QUOTES: Record<QuoteRange, QuoteData> = {
  "1d": quote1d as QuoteData,
  "1m": quote1m as QuoteData,
  "1w": quote1w as QuoteData,
  "1y": quote1y as QuoteData,
};

/**
NVIDIA's daily candles over the past month, from Yahoo Finance.
*/
export const GALLERY_CANDLESTICK = candlestickNvda1m as CandlestickData;

export const GALLERY_WEATHER = weatherNewYork as WeatherData;

/**
Austin's next 24 hours and next ten days, from Open-Meteo.
*/
export const GALLERY_FORECAST = forecastAustin as ForecastData;

export const GALLERY_BOARDING_PASS = flightBa117 as BoardingPassData;

/**
Five miles in kilometers. The card converts on its own, so the slide only needs what the model wrote.
*/
export const GALLERY_CONVERTER = {
  amount: 5,
  from: "miles",
  to: "km",
} as const;

/**
Classic spaghetti carbonara for the homepage gallery.
*/
export const GALLERY_RECIPE: RecipeData = {
  asOf: 1_765_800_000_000,
  cookMinutes: 15,
  description:
    "Silky Roman pasta emulsified with egg yolks, Pecorino Romano, and freshly cracked black pepper.",
  dish: "classic spaghetti carbonara",
  ingredients: [
    { amount: 400, item: "spaghetti", note: null, unit: "g" },
    {
      amount: 150,
      item: "guanciale",
      note: "cut into small strips",
      unit: "g",
    },
    { amount: 4, item: "egg yolks", note: "plus 1 whole egg", unit: null },
    { amount: 80, item: "Pecorino Romano", note: "finely grated", unit: "g" },
    { amount: 1.5, item: "black pepper", note: "freshly cracked", unit: "tsp" },
    {
      amount: null,
      item: "kosher salt",
      note: "for the pasta water",
      unit: null,
    },
  ],
  nutrition: {
    calories: 620,
    carbsGrams: 66,
    fatGrams: 24,
    fiberGrams: 3,
    proteinGrams: 29,
  },
  prepMinutes: 10,
  servings: 4,
  sourceHref: "https://www.seriouseats.com/pasta-alla-carbonara-recipe",
  sourceLabel: "Serious Eats",
  steps: [
    {
      instruction:
        "Bring a large pot of salted water to a boil and cook the spaghetti until just shy of al dente, reserving 1 cup of starchy pasta water.",
      minutes: 9,
      title: "Boil the pasta",
    },
    {
      instruction:
        "Render the guanciale in a cold skillet over medium-low heat until crisp and golden, then turn off the heat.",
      minutes: 6,
      title: "Crisp the guanciale",
    },
    {
      instruction:
        "Whisk the egg yolks, whole egg, grated Pecorino, and cracked black pepper in a bowl until thick and smooth.",
      minutes: null,
      title: "Mix the sauce",
    },
    {
      instruction:
        "Toss the hot spaghetti in the off-heat skillet with the guanciale, stir in the egg mixture with splashes of pasta water until glossy, and serve immediately.",
      minutes: 2,
      title: "Emulsify and serve",
    },
  ],
  title: "Spaghetti Carbonara",
};

/**
SpaceX Starship headlines from the outlets on the news list, one search per range of the card's switch.
*/
export const GALLERY_NEWS: Record<NewsRange, NewsData> = {
  day: newsStarshipDay as NewsData,
  month: newsStarshipMonth as NewsData,
  week: newsStarshipWeek as NewsData,
};

/**
Bitcoin over all time, since it first traded in October 2013.
*/
export const GALLERY_BITCOIN = cryptoBtcAll as CryptoData;

export const GALLERY_SCOREBOARD = scoreboardFinalsGame5 as ScoreboardData;

export const GALLERY_NFL_SCOREBOARD =
  nflScoreboardSuperBowl as NflScoreboardData;

/**
World population every year since 1960, from the World Bank.
*/
export const GALLERY_AREA_CHART = areaChartWorldPopulation as AreaChartData;

/**
The eight largest economies by 2025 GDP, from the World Bank.
*/
export const GALLERY_BAR_CHART = barChartLargestEconomies as BarChartData;

/**
US electricity generation by source in 2025, from the US EIA.
*/
export const GALLERY_PIE_CHART = pieChartUsElectricity as PieChartData;

/**
An apple and a banana by percent of daily value, from USDA FoodData Central.
*/
export const GALLERY_RADAR_CHART = radarChartAppleBanana as RadarChartData;

/**
California's major reservoirs as a percent of capacity, from the state's CDEC.
*/
export const GALLERY_RADIAL_CHART =
  radialChartCaliforniaReservoirs as RadialChartData;

/**
A short signup schema in zod. The model writes the code, so the slide's props are written here instead of saved from a service.
*/
export const GALLERY_CODE = {
  code: `import { z } from "zod";

export const signupSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "At least 8 characters"),
  acceptTerms: z.literal(true),
});

export type SignupForm = z.infer<typeof signupSchema>;`,
  filename: "signup-schema.ts",
  language: "typescript",
} as const;

/**
Starting a Next.js app with pnpm, and what the dev server prints once it is up.
*/
export const GALLERY_TERMINAL = {
  shell: "zsh",
  steps: [
    { command: "pnpm create next-app@latest my-app --yes" },
    { command: "cd my-app" },
    {
      command: "pnpm dev",
      output: "▲ Next.js 16\n- Local: http://localhost:3000\n✓ Ready in 1.2s",
    },
  ],
} as const satisfies { shell: TerminalShell; steps: readonly TerminalStep[] };

/**
A promise chain rewritten with async/await. The model writes both versions, so the slide's props are written here.
*/
export const GALLERY_DIFF = {
  filename: "loadUser.js",
  firstLine: 1,
  language: "javascript",
  original: `function loadUser(id) {
  return fetch(\`/api/users/\${id}\`)
    .then((res) => res.json())
    .then((data) => data.user);
}`,
  updated: `async function loadUser(id) {
  const res = await fetch(\`/api/users/\${id}\`);
  const data = await res.json();
  return data.user;
}`,
} as const;

/**
A Next.js App Router project, with a note on what each file does.
*/
export const GALLERY_FILE_TREE = fileTreeNextjs as {
  root: string;
  entries: readonly FileTreeEntry[];
};

/**
A React list that maps over a prop that can be undefined. The model reads the pasted error, so the slide's props are written here.
*/
export const GALLERY_STACK_TRACE = {
  error: "TypeError: Cannot read properties of undefined (reading 'map')",
  frames: [
    {
      column: 14,
      file: "app/users/user-list.tsx",
      function: "UserList",
      line: 6,
    },
    {
      column: 22,
      file: "node_modules/react-dom/cjs/react-dom-client.development.js",
      function: "renderWithHooks",
      line: 5652,
    },
    {
      column: 18,
      file: "node_modules/react-dom/cjs/react-dom-client.development.js",
      function: "beginWork",
      line: 10_476,
    },
    {
      column: 10,
      file: "app/users/page.tsx",
      function: "UsersPage",
      line: 14,
    },
  ],
  language: "tsx",
  source: {
    // Joined lines rather than a template literal: the JSX braces read as misplaced interpolation to the linter.
    code: [
      "export function UserList({ users }: { users?: User[] }) {",
      "  return (",
      "    <ul>",
      "      {users.map((user) => (",
      "        <li key={user.id}>{user.name}</li>",
      "      ))}",
    ].join("\n"),
    firstLine: 3,
  },
  suggestedFix:
    "`users` is optional, so it is undefined when the page renders before the data loads. Default it to an empty array: `{ users = [] }`.",
} as const;
