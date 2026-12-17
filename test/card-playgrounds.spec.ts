import { expect, test } from "@playwright/test";
import { expectReplayedPrompt } from "./helpers";

const CARD_PAGES = [
  { path: "/docs/quote", prompt: "How's NVDA doing?", title: "Quote" },
  {
    path: "/docs/weather",
    prompt: "What's the weather in New York?",
    title: "Weather",
  },
  {
    path: "/docs/forecast",
    prompt: "What's the weather looking like in Austin this weekend?",
    title: "Forecast",
  },
  {
    path: "/docs/candlestick",
    prompt: "How did NVDA trade this month?",
    title: "Candlestick",
  },
  { path: "/docs/crypto", prompt: "How's Bitcoin doing?", title: "Crypto" },
  {
    path: "/docs/code-block",
    prompt: "Write a zod schema for a user signup form",
    title: "Code block",
  },
  {
    path: "/docs/terminal",
    prompt: "How do I start a new Next.js app with pnpm?",
    title: "Terminal",
  },
  {
    path: "/docs/diff",
    prompt:
      // eslint-disable-next-line no-template-curly-in-string -- the JavaScript the user pastes, not a template
      "Make this async/await:\n\nfunction loadUser(id) {\n  return fetch(`/api/users/${id}`)\n    .then((res) => res.json())\n    .then((data) => data.user);\n}",
    title: "Diff",
  },
  {
    path: "/docs/file-tree",
    prompt: "How is a Next.js App Router project laid out?",
    title: "File tree",
  },
  {
    path: "/docs/stack-trace",
    prompt:
      "Why does this crash?\n\nTypeError: Cannot read properties of undefined (reading 'map')\n    at UserList (app/users/user-list.tsx:6:14)\n    at renderWithHooks (node_modules/react-dom/cjs/react-dom-client.development.js:5652:22)\n    at beginWork (node_modules/react-dom/cjs/react-dom-client.development.js:10476:18)\n    at UsersPage (app/users/page.tsx:14:10)\n\napp/users/user-list.tsx:\ntype User = { id: string; name: string };\n\nexport function UserList({ users }: { users?: User[] }) {\n  return (\n    <ul>\n      {users.map((user) => (\n        <li key={user.id}>{user.name}</li>\n      ))}\n    </ul>\n  );\n}",
    title: "Stack trace",
  },
  {
    path: "/docs/flights",
    prompt: "Show my boarding pass for BA 117 on November 3, 2026.",
    title: "Flights",
  },
  {
    path: "/docs/converter",
    prompt: "How far is 5 miles in km?",
    title: "Converter",
  },
  {
    path: "/docs/recipe",
    prompt: "How do I make classic spaghetti carbonara?",
    title: "Recipe",
  },
  {
    path: "/docs/news",
    prompt: "Any news about SpaceX Starship?",
    title: "News",
  },
  {
    path: "/docs/scoreboard",
    prompt: "What's the Lakers score?",
    title: "NBA scoreboard",
  },
  {
    path: "/docs/nfl-scoreboard",
    prompt: "What's the Chiefs score?",
    title: "NFL scoreboard",
  },
  {
    path: "/docs/standings",
    prompt: "Show me the Western Conference standings.",
    title: "NBA standings",
  },
  {
    path: "/docs/nba-cup",
    prompt: "Show me NBA Cup West Group A.",
    title: "NBA Cup",
  },
  {
    path: "/docs/player",
    prompt: "How's LeBron James doing?",
    title: "NBA player",
  },
  {
    path: "/docs/win-probability",
    prompt: "Who's going to win the Knicks game on October 20?",
    title: "NBA win probability",
  },
  {
    path: "/docs/bar-chart",
    prompt: "Which countries have the largest economies?",
    title: "Bar Chart",
  },
  {
    path: "/docs/pie-chart",
    prompt: "What's the US electricity mix by source?",
    title: "Pie Chart",
  },
  {
    path: "/docs/radar-chart",
    prompt: "Compare the nutrition of an apple and a banana",
    title: "Radar Chart",
  },
  {
    path: "/docs/radial-chart",
    prompt: "How full are California's major reservoirs?",
    title: "Radial Chart",
  },
] as const;

test.describe("Card playgrounds", () => {
  for (const { path, prompt, title } of CARD_PAGES) {
    test(`${title} replays its first recorded chat`, async ({ page }) => {
      await page.goto(path);

      await expect(
        page.getByRole("heading", { level: 1, name: title })
      ).toBeVisible();
      await expectReplayedPrompt(page, prompt);
    });
  }
});
