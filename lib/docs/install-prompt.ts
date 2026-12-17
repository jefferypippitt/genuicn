/* eslint-disable unicorn/no-incorrect-template-string-interpolation -- the prompts quote JSX like {loading} and {props.date} for the reader's code, not as template slots */

function chatSetup(origin: string) {
  return `1. If the project doesn't have the genuicn chat yet (no features/chat/chat-catalog.ts), install it once:
npx shadcn@latest add ${origin}/r/chat.json --overwrite
It adds a json-render chat (Vercel AI SDK, Fluid Functionalism UI) with app/api/chat/route.ts, a /chat page, and features/chat/chat-catalog.ts, features/chat/chat-registry.tsx and features/chat/chat-steps.ts where cards are turned on. Each reply shows Fluid Functionalism's ThinkingSteps (looking up each card's data with linked sources, done; or just writing it, done, for a card with nothing to look up like a code block or a terminal), then folds them away and shows the cards as the final answer. --overwrite lets it replace stock shadcn files of the same name (button.tsx, tooltip.tsx); check those first if they were customized. It adds AI_GATEWAY_API_KEY to .env.local: ask me for the key (Vercel dashboard > AI Gateway > API Keys) instead of inventing one.`;
}

function candlestickInstallPrompt(origin: string): string {
  return `Add the Candlestick card from genuicn to my Next.js app. It's a live candlestick chart (open, high, low and close per period, volume, a price axis and a 1D/1W/1M/6M/1Y switch) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/candlestick.json
It adds features/candlestick/ and app/api/candlestick/route.ts, which the card loads candles from (Yahoo Finance, no API key). Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { candlestickCatalogEntry } from "@/features/candlestick/candlestick-catalog";
  CandlestickCard: candlestickCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveCandlestickCard } from "@/features/candlestick/components/live-candlestick-card";
  CandlestickCard: ({ props, loading }) => (
    <LiveCandlestickCard ticker={props.ticker || undefined} range={props.range ?? "1m"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { candlestickLookup } from "@/features/candlestick/candlestick-steps";
  CandlestickCard: candlestickLookup,

4. Check it: run the dev server, open /chat and ask "How did NVDA trade this month?", then "How choppy were Apple and Microsoft this week?" for several cards in one reply. People rarely say "candlestick": the model picks this card when a question is about how a stock moved (how it traded, swings, highs and lows, volume, the chart) and the Quote card when it is about where a stock stands.

The model only writes the card's props; the card fetches the candles itself:
- ticker: string, e.g. "NVDA"
- range: "1d" | "1w" | "1m" | "6m" | "1y" | null (null means the past month)

Docs: ${origin}/docs/candlestick`;
}

function cryptoInstallPrompt(origin: string): string {
  return `Add the Crypto card from genuicn to my Next.js app. It's a live crypto price card (price, change, market cap, 24-hour volume and a trend line with a 24H/1W/1M/1Y/All switch) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/crypto.json
It adds features/crypto/ and app/api/crypto/route.ts, which the card loads prices from (CoinGecko's public API, plus Kraken's for the All range, neither needs an API key). CoinGecko's free tier allows only a few requests a minute, so the route caches each coin and range and serves the last good price when CoinGecko is busy; leave that in place. Coin logos load as plain <img> tags from coin-images.coingecko.com: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { cryptoCatalogEntry } from "@/features/crypto/crypto-catalog";
  CryptoCard: cryptoCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveCryptoCard } from "@/features/crypto/components/live-crypto-card";
  CryptoCard: ({ props, loading }) => (
    <LiveCryptoCard symbol={props.symbol || undefined} range={props.range ?? "24h"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { cryptoLookup } from "@/features/crypto/crypto-steps";
  CryptoCard: cryptoLookup,

4. Check it: run the dev server, open /chat and ask "How's Bitcoin doing?", then "Prices for Bitcoin, Ethereum and Solana?" for several cards in one reply.

The model only writes the card's props; the card fetches the numbers itself:
- symbol: string, e.g. "BTC"
- range: "24h" | "1w" | "1m" | "1y" | "all" | null (null means the past 24 hours)

Docs: ${origin}/docs/crypto`;
}

function quoteInstallPrompt(origin: string): string {
  return `Add the Quote card from genuicn to my Next.js app. It's a live stock quote card (price, change, a trend line and a 1D/1W/1M/1Y switch) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/quote.json
It adds features/quote/ and app/api/quote/route.ts, which the card loads live quotes from (Yahoo Finance, no API key). Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { quoteCatalogEntry } from "@/features/quote/quote-catalog";
  QuoteCard: quoteCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveQuoteCard } from "@/features/quote/components/live-quote-card";
  QuoteCard: ({ props, loading }) => (
    <LiveQuoteCard ticker={props.ticker} range={props.range ?? "1d"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { quoteLookup } from "@/features/quote/quote-steps";
  QuoteCard: quoteLookup,

4. Check it: run the dev server, open /chat and ask "How's NVDA doing?", then "Prices for NVDA, Apple and Tesla?" for several cards in one reply.

The model only writes the card's props; the card fetches the numbers itself:
- ticker: string, e.g. "NVDA"
- range: "1d" | "1w" | "1m" | "1y" | null (null means today)

Docs: ${origin}/docs/quote`;
}

function weatherInstallPrompt(origin: string): string {
  return `Add the Weather card from genuicn to my Next.js app. It's a live weather card (temperature, conditions, and high and low, on an animated sky that matches the time of day and the weather there) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/weather.json
It adds features/weather/ and app/api/weather/route.ts, which the card loads live forecasts from (Open-Meteo, no API key). Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { weatherCatalogEntry } from "@/features/weather/weather-catalog";
  WeatherCard: weatherCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveWeatherCard } from "@/features/weather/components/live-weather-card";
  WeatherCard: ({ props, loading }) => (
    <LiveWeatherCard location={props.location || undefined} units={props.units} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { weatherLookup } from "@/features/weather/weather-steps";
  WeatherCard: weatherLookup,

4. Check it: run the dev server, open /chat and ask "What's the weather in Austin?", then "Weather in Tokyo, London and New York?" for several cards in one reply.

The model only writes the card's props; the card fetches the forecast itself:
- location: string, e.g. "Austin" or "Paris, France"
- units: "f" | "c" | null (null means the place's usual units)

Docs: ${origin}/docs/weather`;
}

function forecastInstallPrompt(origin: string): string {
  return `Add the Forecast card from genuicn to my Next.js app. It's a live forecast card (the next 24 hours every two hours, or the next 10 days with each day's high, low and chance of rain, and a switch between them) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/forecast.json
It adds features/forecast/, the shared weather files it uses (features/weather/weather-schema.ts, weather-queries.ts and components/weather-icon.tsx), and app/api/forecast/route.ts, which the card loads live forecasts from (Open-Meteo, no API key). Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { forecastCatalogEntry } from "@/features/forecast/forecast-catalog";
  ForecastCard: forecastCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveForecastCard } from "@/features/forecast/components/live-forecast-card";
  ForecastCard: ({ props, loading }) => (
    <LiveForecastCard location={props.location || undefined} units={props.units} view={props.view ?? "daily"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { forecastLookup } from "@/features/forecast/forecast-steps";
  ForecastCard: forecastLookup,

4. Check it: run the dev server, open /chat and ask "Will it rain in Seattle this afternoon?", then "What's the forecast for Chicago and Denver next week?" for several cards in one reply. People rarely say "forecast": the model picks this card when a question is about weather that has not happened yet (later today, tonight, tomorrow, the weekend, rain chances) and the Weather card, if installed, when it is about the weather now.

The model only writes the card's props; the card fetches the forecast itself:
- location: string, e.g. "Austin" or "Paris, France"
- units: "f" | "c" | null (null means the place's usual units)
- view: "hourly" | "daily" | null (null means daily)

Docs: ${origin}/docs/forecast`;
}

function flightsInstallPrompt(origin: string): string {
  return `Add the Flights card from genuicn to my Next.js app. It's a live boarding pass shaped like a ticket (the route over a world map, or the whole ticket in the airline's colors, flight, date, passenger, class, boarding time, terminal, gate, group and seat) that the chat's model can show for the user's flights, plus a check-in assistant: a page that finds the booking (reference and last name), asks for bags, a seat and extras with Fluid Functionalism's AskUserQuestions, reviews the price, then shows the pass.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/flights.json
It adds features/flights/, app/api/flights/route.ts (the pass) app/api/flights/check-in/route.ts (the pass plus a seat map of the cabin for check-in) and app/api/flights/search/route.ts (flights between two cities on a date, from the demo timetable in features/flights/flight-network.ts), and Fluid Functionalism's AskUserQuestions for the assistant's questions. The route comes from adsbdb (no API key). The booking (passenger, seat, class, terminal, gate, group, boarding time) comes from getBooking in features/flights/flight-booking.ts, and the check-in seat map and its prices from getSeatMap next to it; both return demo data: point it at my booking system for the signed-in traveler when I'm ready, and leave the rest of the API route alone. Airline logos load as plain <img> tags from pics.avs.io (no API key, no next.config change), with a letter tile when a logo is missing or blocked: if my app sets a Content-Security-Policy, add https://pics.avs.io to img-src, or point airlineLogoUrl in features/flights/flight-schema.ts at my own logo host.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { boardingPassCatalogEntry } from "@/features/flights/flight-catalog";
  BoardingPass: boardingPassCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveBoardingPassCard } from "@/features/flights/components/live-boarding-pass-card";
  BoardingPass: ({ props, loading }) => (
    <LiveBoardingPassCard flight={props.flight || undefined} date={props.date} variant={props.variant ?? "map"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for these cards)
  import { boardingPassLookup } from "@/features/flights/flight-steps";
  BoardingPass: boardingPassLookup,
For the check-in assistant, add a page that renders it in a full-height column (it needs no model and no chat box):
  import CheckInAgent from "@/features/flights/components/check-in-agent";
  <main className="mx-auto flex h-svh w-full max-w-2xl flex-col"><CheckInAgent className="flex-1" /></main>

4. Check it: run the dev server, open /chat and ask "Show my boarding pass for BA 117 on November 3", then "Boarding passes for BA 117 and UA 837?" for several cards in one reply. Then open the check-in assistant's page, pick "Check in for my flight", enter any 6-character reference like K7QD2M and a last name, and answer the questions: it ends with the pass in the seat you picked, with your extras.

The model only writes the card's props; the card loads its data itself:
- flight: string, e.g. "BA 117"
- date: string | null, as YYYY-MM-DD (null means today)
- variant: "map" | "brand" | null. "brand" paints the ticket in the airline's colors from features/flights/airline-brands.ts. Null means "map", the world map ticket.

Docs: ${origin}/docs/flights`;
}

function scoreboardInstallPrompt(origin: string): string {
  return `Add the NBA scoreboard card from genuicn to my Next.js app. It's a live scoreboard for one NBA game (both teams with their logos and records, the score, the clock or final, and a table of each quarter played so far) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/scoreboard.json
It adds features/scoreboard/ and app/api/scoreboard/route.ts, which the card loads scores from (ESPN's public site API, no API key). A game in progress reads its score again every 30 seconds. Team logos load as plain <img> tags from a.espncdn.com, with a letter tile when a logo is missing or blocked: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { scoreboardCatalogEntry } from "@/features/scoreboard/scoreboard-catalog";
  ScoreboardCard: scoreboardCatalogEntry,
features/chat/chat-registry.tsx
  import LiveScoreboardCard from "@/features/scoreboard/components/live-scoreboard-card";
  ScoreboardCard: ({ props, loading }) => (
    <LiveScoreboardCard team={props.team || undefined} date={props.date} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { scoreboardLookup } from "@/features/scoreboard/scoreboard-steps";
  ScoreboardCard: scoreboardLookup,

4. Check it: run the dev server, open /chat and ask "What's the Lakers score?", then "Scores for the Heat, the Knicks and the Warriors?" for several cards in one reply.

The model only writes the card's props; the card fetches the score itself:
- team: string, the NBA team, e.g. "Los Angeles Lakers"
- date: string | null, as YYYY-MM-DD (null means the team's current game: today's, or the closest one to now)

Docs: ${origin}/docs/scoreboard`;
}

function nflScoreboardInstallPrompt(origin: string): string {
  return `Add the NFL scoreboard card from genuicn to my Next.js app. It's a live scoreboard for one NFL game (both teams with their logos and records, the score, the quarter and clock or final, and a table of each quarter played so far) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/nfl-scoreboard.json
It adds features/nfl-scoreboard/ and app/api/nfl-scoreboard/route.ts, which the card loads scores from (ESPN's public site API, no API key). A game in progress reads its score again every 30 seconds. Team logos load as plain <img> tags from a.espncdn.com, with a letter tile when a logo is missing or blocked: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { nflScoreboardCatalogEntry } from "@/features/nfl-scoreboard/nfl-scoreboard-catalog";
  NflScoreboardCard: nflScoreboardCatalogEntry,
features/chat/chat-registry.tsx
  import LiveNflScoreboardCard from "@/features/nfl-scoreboard/components/live-nfl-scoreboard-card";
  NflScoreboardCard: ({ props, loading }) => (
    <LiveNflScoreboardCard team={props.team || undefined} date={props.date} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { nflScoreboardLookup } from "@/features/nfl-scoreboard/nfl-scoreboard-steps";
  NflScoreboardCard: nflScoreboardLookup,

4. Check it: run the dev server, open /chat and ask "What's the Chiefs score?", then "Scores for the Chiefs, the Cowboys and the Ravens?" for several cards in one reply.

The model only writes the card's props; the card fetches the score itself:
- team: string, the NFL team, e.g. "Kansas City Chiefs"
- date: string | null, as YYYY-MM-DD (null means the team's current game: this week's, or the closest one to now)

Docs: ${origin}/docs/nfl-scoreboard`;
}

function standingsInstallPrompt(origin: string): string {
  return `Add the NBA standings card from genuicn to my Next.js app. It's one conference's regular-season table (each team's place, logo, wins, losses, win percentage, games behind, conference, home, away and last-ten records, and streak) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/standings.json
It adds features/standings/, app/api/standings/route.ts, which the card loads the table from (ESPN's public site API, no API key), and Fluid Functionalism's Table. Team logos load as plain <img> tags from a.espncdn.com, with the team's letters when a logo is missing or blocked: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show both conferences):
features/chat/chat-catalog.ts
  import { standingsCatalogEntry } from "@/features/standings/standings-catalog";
  StandingsCard: standingsCatalogEntry,
features/chat/chat-registry.tsx
  import LiveStandingsCard from "@/features/standings/components/live-standings-card";
  StandingsCard: ({ props, loading }) => (
    <LiveStandingsCard conference={props.conference || undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { standingsLookup } from "@/features/standings/standings-steps";
  StandingsCard: standingsLookup,

4. Check it: run the dev server, open /chat and ask "Show me the Western Conference standings", then "NBA standings" for both conferences in one reply.

The model only writes the card's props; the card fetches the table itself:
- conference: "east" | "west"

Docs: ${origin}/docs/standings`;
}

function nbaCupInstallPrompt(origin: string): string {
  return `Add the NBA Cup card from genuicn to my Next.js app. It's one NBA Cup group's table this season (its five teams in order, each with its logo, games played, wins, losses, points for and against, and point difference) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/nba-cup.json
It adds features/nba-cup/, app/api/nba-cup/route.ts, which the card loads the table from (the NBA's public stats API, no API key; the route sends the browser-like headers that API needs, and keeps one answer for all six groups for a minute), and Fluid Functionalism's Table. Team logos load as plain <img> tags from a.espncdn.com, with the team's letters when a logo is missing or blocked: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several groups):
features/chat/chat-catalog.ts
  import { nbaCupCatalogEntry } from "@/features/nba-cup/nba-cup-catalog";
  NbaCupCard: nbaCupCatalogEntry,
features/chat/chat-registry.tsx
  import LiveNbaCupCard from "@/features/nba-cup/components/live-nba-cup-card";
  NbaCupCard: ({ props, loading }) => (
    <LiveNbaCupCard group={props.group || undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { nbaCupLookup } from "@/features/nba-cup/nba-cup-steps";
  NbaCupCard: nbaCupLookup,

4. Check it: run the dev server, open /chat and ask "Show me NBA Cup West Group A", then "NBA Cup standings" for all six groups in one reply.

The model only writes the card's props; the card fetches the table itself:
- group: "east-a" | "east-b" | "east-c" | "west-a" | "west-b" | "west-c"

Docs: ${origin}/docs/nba-cup`;
}

function playerInstallPrompt(origin: string): string {
  return `Add the NBA player card from genuicn to my Next.js app. It shows NBA players this season, one row each in one table (photo, number, name, height, age and experience, with points, assists, rebounds and steals per game, and the team each plays for now), so the chat's model can show one player or compare several. It finds each player's current team itself, so trades and signings are always up to date.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/player.json
It adds features/player/, app/api/player/route.ts, which the card loads the player from (ESPN's public site API, no API key), and Fluid Functionalism's Table and ScrollArea. Before a season's first games, the averages come from the season before. Player photos load as plain <img> tags from a.espncdn.com: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { playerCatalogEntry } from "@/features/player/player-catalog";
  PlayerCard: playerCatalogEntry,
features/chat/chat-registry.tsx
  import LivePlayerCard from "@/features/player/components/live-player-card";
  PlayerCard: ({ props, loading }) => (
    <LivePlayerCard players={props.players} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { playerLookup } from "@/features/player/player-steps";
  PlayerCard: playerLookup,

4. Check it: run the dev server, open /chat and ask "How's LeBron James doing?", then "Compare LeBron James and Victor Wembanyama" for both in one table.

The model only writes the card's props; the card fetches the players itself:
- players: string[], the NBA players' full names, e.g. ["LeBron James", "Victor Wembanyama"]

Docs: ${origin}/docs/player`;
}

function winProbabilityInstallPrompt(origin: string): string {
  return `Add the NBA win probability card from genuicn to my Next.js app. It's one card for one NBA game: each team's logo and name over a bar in its color (Fluid's scrubber Slider, read-only — you can't scrub the odds — with the percent in the bar) and what a win pays back (1.9x for 53%), that the chat's model can show. Before tip-off it shows ESPN's prediction, during the game the live chance (read again every 30 seconds), and after it the result.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/win-probability.json
It adds features/win-probability/ and app/api/win-probability/route.ts, which the card loads the chances from (ESPN's public site API, no API key), the NBA scoreboard's game lookup in features/scoreboard/, which finds the game, and Fluid Functionalism's Slider (the scrubber design, shown read-only as each team's bar). Team logos load as plain <img> tags from a.espncdn.com: if my app sets a Content-Security-Policy, add it to img-src.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several games):
features/chat/chat-catalog.ts
  import { winProbabilityCatalogEntry } from "@/features/win-probability/win-probability-catalog";
  WinProbabilityCard: winProbabilityCatalogEntry,
features/chat/chat-registry.tsx
  import LiveWinProbabilityCard from "@/features/win-probability/components/live-win-probability-card";
  WinProbabilityCard: ({ props, loading }) => (
    <LiveWinProbabilityCard team={props.team || undefined} date={props.date} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { winProbabilityLookup } from "@/features/win-probability/win-probability-steps";
  WinProbabilityCard: winProbabilityLookup,

4. Check it: run the dev server, open /chat and ask "Who's going to win the Knicks game?", then "Odds for the Celtics and Thunder games" for two cards in one reply.

The model only writes the card's props; the card fetches the chances itself:
- team: string, one of the two teams, e.g. "New York Knicks"
- date: string | null, as YYYY-MM-DD (null means the team's current game: today's, or the closest one to now)

Docs: ${origin}/docs/win-probability`;
}

function areaChartInstallPrompt(origin: string): string {
  return `Add the Area Chart card from genuicn to my Next.js app. It's a live area chart for any chartable question (latest value, change over the window, a filled trend). The model writes a free-text topic from the user's ask; the card searches the web with Parallel and draws the series — like the boarding pass resolves a flight number. For long multi-decade series only, the model can set ranges: true to show a 10Y/25Y/50Y/Max switch.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/area-chart.json
It adds features/area-chart/ and app/api/area-chart/route.ts. The route uses Parallel web search + extract (@parallel-web/ai-sdk-tools) and the same AI Gateway model as chat to research the topic. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { areaChartCatalogEntry } from "@/features/area-chart/area-chart-catalog";
  AreaChartCard: areaChartCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveAreaChartCard } from "@/features/area-chart/components/live-area-chart-card";
  AreaChartCard: ({ props, loading }) => (
    <LiveAreaChartCard topic={props.topic || undefined} range={props.range ?? undefined} ranges={props.ranges ?? false} compare={props.compare ?? undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { areaChartLookup } from "@/features/area-chart/area-chart-steps";
  AreaChartCard: areaChartLookup,

4. Check it: run the dev server, open /chat and ask "what is the current world population", then "how much of US electricity comes from solar?" or "how has global temperature changed?".

The model only writes the card's props; the card fetches the numbers itself:
- topic: string, the user's chartable ask, e.g. "world population", "US solar share of electricity", or "global mean temperature anomaly"
- ranges: boolean | null — true only for long multi-decade series that should show 10Y/25Y/50Y/Max tabs; false/null hides them
- range: "10y" | "25y" | "50y" | "max" | null (with ranges true, null means 50y; otherwise null means max)

Docs: ${origin}/docs/area-chart`;
}

function barChartInstallPrompt(origin: string): string {
  return `Add the Bar Chart card from genuicn to my Next.js app. It's a live bar chart for any comparison across categories (countries, states, companies, energy sources), one bar per category with its value. The model writes a free-text topic from the user's ask; the card searches the web with Parallel and draws the bars, biggest first.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/bar-chart.json
It adds features/bar-chart/ and app/api/bar-chart/route.ts. The route uses Parallel web search + extract (@parallel-web/ai-sdk-tools) and the same AI Gateway model as chat to research the topic. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { barChartCatalogEntry } from "@/features/bar-chart/bar-chart-catalog";
  BarChartCard: barChartCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveBarChartCard } from "@/features/bar-chart/components/live-bar-chart-card";
  BarChartCard: ({ props, loading }) => (
    <LiveBarChartCard topic={props.topic || undefined} limit={props.limit ?? undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { barChartLookup } from "@/features/bar-chart/bar-chart-steps";
  BarChartCard: barChartLookup,

4. Check it: run the dev server, open /chat and ask "which countries have the largest economies?", then "what are the 5 most populous US states?".

The model only writes the card's props; the card fetches the numbers itself:
- topic: string, the user's comparison, e.g. "GDP by country", "most populous US states", or "US electricity generation by source"
- limit: number | null — how many bars, 2–12 (null means 8)

Docs: ${origin}/docs/bar-chart`;
}

function pieChartInstallPrompt(origin: string): string {
  return `Add the Pie Chart card from genuicn to my Next.js app. It's a live donut chart for how one whole splits into its parts (an electricity mix, market share, a budget), each slice with its share. The model writes a free-text topic from the user's ask; the card searches the web with Parallel and draws the slices, biggest first, folding the smallest into Other.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/pie-chart.json
It adds features/pie-chart/ and app/api/pie-chart/route.ts. The route uses Parallel web search + extract (@parallel-web/ai-sdk-tools) and the same AI Gateway model as chat to research the topic. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { pieChartCatalogEntry } from "@/features/pie-chart/pie-chart-catalog";
  PieChartCard: pieChartCatalogEntry,
features/chat/chat-registry.tsx
  import { LivePieChartCard } from "@/features/pie-chart/components/live-pie-chart-card";
  PieChartCard: ({ props, loading }) => (
    <LivePieChartCard topic={props.topic || undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { pieChartLookup } from "@/features/pie-chart/pie-chart-steps";
  PieChartCard: pieChartLookup,

4. Check it: run the dev server, open /chat and ask "what's the US electricity mix by source?", then "global smartphone market share by vendor".

The model only writes the card's props; the card fetches the numbers itself:
- topic: string, from the user's question, e.g. "US electricity generation by source" or "global smartphone market share by vendor"

Docs: ${origin}/docs/pie-chart`;
}

function radarChartInstallPrompt(origin: string): string {
  return `Add the Radar Chart card from genuicn to my Next.js app. It's a live radar (spider) chart that profiles one to three subjects across the same few measures on one scale (an index, benchmark scores, nutrition), one shape per subject. The model writes a free-text topic from the user's ask; the card searches the web with Parallel and draws the web.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/radar-chart.json
It adds features/radar-chart/ and app/api/radar-chart/route.ts. The route uses Parallel web search + extract (@parallel-web/ai-sdk-tools) and the same AI Gateway model as chat to research the topic. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { radarChartCatalogEntry } from "@/features/radar-chart/radar-chart-catalog";
  RadarChartCard: radarChartCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveRadarChartCard } from "@/features/radar-chart/components/live-radar-chart-card";
  RadarChartCard: ({ props, loading }) => (
    <LiveRadarChartCard topic={props.topic || undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { radarChartLookup } from "@/features/radar-chart/radar-chart-steps";
  RadarChartCard: radarChartLookup,

4. Check it: run the dev server, open /chat and ask "how do Norway and Japan compare on the OECD Better Life Index?", then "compare the nutrition of an apple and a banana".

The model only writes the card's props; the card fetches the numbers itself:
- topic: string, from the user's question, e.g. "Better Life Index: Norway vs Japan" or "apple vs banana nutrition"

Docs: ${origin}/docs/radar-chart`;
}

function radialChartInstallPrompt(origin: string): string {
  return `Add the Radial Chart card from genuicn to my Next.js app. It's a live radial chart for how full or how far along a few items are against the same mark (reservoir levels, renewable shares, adoption rates), one ring per item. The model writes a free-text topic from the user's ask; the card searches the web with Parallel and draws the rings, the largest outermost.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/radial-chart.json
It adds features/radial-chart/ and app/api/radial-chart/route.ts. The route uses Parallel web search + extract (@parallel-web/ai-sdk-tools) and the same AI Gateway model as chat to research the topic. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { radialChartCatalogEntry } from "@/features/radial-chart/radial-chart-catalog";
  RadialChartCard: radialChartCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveRadialChartCard } from "@/features/radial-chart/components/live-radial-chart-card";
  RadialChartCard: ({ props, loading }) => (
    <LiveRadialChartCard topic={props.topic || undefined} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { radialChartLookup } from "@/features/radial-chart/radial-chart-steps";
  RadialChartCard: radialChartLookup,

4. Check it: run the dev server, open /chat and ask "how full are California's reservoirs?", then "what share of electricity is renewable in Germany, the UK and the US?".

The model only writes the card's props; the card fetches the numbers itself:
- topic: string, from the user's question, e.g. "California reservoir levels" or "renewable share of electricity in Germany, the UK and the US"

Docs: ${origin}/docs/radial-chart`;
}

function codeBlockInstallPrompt(origin: string): string {
  return `Add the Code block card from genuicn to my Next.js app. It's a code block card (the code the model writes, highlighted for its language with Shiki, with line numbers, called-out lines and a copy button) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/code-block.json
It adds features/code-block/. The model writes the code, so there is no API route and no API key.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { codeBlockCatalogEntry } from "@/features/code-block/code-block-catalog";
  CodeBlockCard: codeBlockCatalogEntry,
features/chat/chat-registry.tsx
  import CodeBlockCard from "@/features/code-block/components/code-block-card";
  CodeBlockCard: ({ props, loading }) => (
    <CodeBlockCard code={props.code} language={props.language} filename={props.filename} highlight={props.highlight} streaming={loading} />
  ),
The card has no thinking steps, so it needs no entry in features/chat/chat-steps.ts.

4. Check it: run the dev server, open /chat and ask "Write a zod schema for a user signup form".

The model writes these props:
- code: string, the code itself, with no Markdown fences
- language: string, e.g. "tsx", "python" or "yaml"
- filename: string | null, e.g. "app/page.tsx"
- highlight: number[] | null, line numbers to call out

Docs: ${origin}/docs/code-block`;
}

function terminalInstallPrompt(origin: string): string {
  return `Add the Terminal card from genuicn to my Next.js app. It's a terminal window card (the commands the model tells the user to run, in order, each with a copy button, and what a command prints when it helps) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/terminal.json
It adds features/terminal/. The model writes the commands, so there is no API route and no API key.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { terminalCatalogEntry } from "@/features/terminal/terminal-catalog";
  TerminalCard: terminalCatalogEntry,
features/chat/chat-registry.tsx
  import TerminalCard from "@/features/terminal/components/terminal-card";
  TerminalCard: ({ props, loading }) => (
    <TerminalCard steps={props.steps} shell={props.shell} cwd={props.cwd} streaming={loading} />
  ),
The card has no thinking steps, so it needs no entry in features/chat/chat-steps.ts.

4. Check it: run the dev server, open /chat and ask "How do I start a new Next.js app with pnpm?". Install the Code block card too, and a question like "Add Tailwind to my Vite app" gets the commands in a terminal and the file changes in code blocks.

The model writes these props:
- steps: { command: string, output: string | null }[], in the order to run them
- shell: "bash" | "zsh" | "fish" | "powershell" | null (null means zsh)
- cwd: string | null, the directory in the prompt, e.g. "~/my-app"

Docs: ${origin}/docs/terminal`;
}

function diffInstallPrompt(origin: string): string {
  return `Add the Diff card from genuicn to my Next.js app. It's a diff card (one file's change, with the lines added and removed, the changed words marked, Shiki highlighting, unchanged code folded, and a copy button for the new version) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/diff.json
It adds features/diff/, plus the Code block card's highlighter and language list in features/code-block/ (skip overwriting them if the Code block card is already installed). The model writes the code before and after, and the card works out the diff, so there is no API route and no API key.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { diffCatalogEntry } from "@/features/diff/diff-catalog";
  DiffCard: diffCatalogEntry,
features/chat/chat-registry.tsx
  import DiffCard from "@/features/diff/components/diff-card";
  DiffCard: ({ props, loading }) => (
    <DiffCard filename={props.filename} firstLine={props.firstLine} language={props.language} original={props.original} updated={props.updated} streaming={loading} />
  ),
The card has no thinking steps, so it needs no entry in features/chat/chat-steps.ts.

4. Check it: run the dev server, open /chat and paste a short function with a request to change it, like "Make this async: function load() { return fetch('/api/user').then((r) => r.json()); }".

The model writes these props:
- filename: string, e.g. "app/page.tsx"
- firstLine: number | null, the line in the file where original starts (null means 1)
- language: string | null, e.g. "tsx" (null goes by the file name)
- original: string, the code as it is now
- updated: string, the same code after the change

Docs: ${origin}/docs/diff`;
}

function fileTreeInstallPrompt(origin: string): string {
  return `Add the File tree card from genuicn to my Next.js app. It's a file tree card (a project's folders and files as an editor's sidebar shows them, with the files a change touches marked added, modified, renamed or deleted, and a copy button for the tree as text) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/file-tree.json
It adds features/file-tree/. The model writes the paths and the card builds the folders, so there is no API route and no API key.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { fileTreeCatalogEntry } from "@/features/file-tree/file-tree-catalog";
  FileTreeCard: fileTreeCatalogEntry,
features/chat/chat-registry.tsx
  import FileTreeCard from "@/features/file-tree/components/file-tree-card";
  FileTreeCard: ({ props, loading }) => (
    <FileTreeCard entries={props.entries} root={props.root} streaming={loading} />
  ),
The card has no thinking steps, so it needs no entry in features/chat/chat-steps.ts.

4. Check it: run the dev server, open /chat and ask "How is a Next.js App Router project laid out?". Install the Diff and Code block cards too, and a question like "Add a sign-in page to my Next.js app" gets the files it touches in a tree and the code after it.

The model writes these props:
- entries: { path: string, status: "added" | "modified" | "deleted" | "renamed" | null, note: string | null }[], one per file (a path ending in "/" is an empty folder)
- root: string | null, the project folder's name, e.g. "my-app"

Docs: ${origin}/docs/file-tree`;
}

function stackTraceInstallPrompt(origin: string): string {
  return `Add the Stack trace card from genuicn to my Next.js app. It's a stack trace card (an error, the line that failed with Shiki highlighting, the calls that led to it with library frames folded, a likely fix, and a copy button for the trace) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/stack-trace.json
It adds features/stack-trace/, plus the Code block card's highlighter and language list in features/code-block/ (skip overwriting them if the Code block or Diff card is already installed). The model reads the error the user pastes, so there is no API route and no API key.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { stackTraceCatalogEntry } from "@/features/stack-trace/stack-trace-catalog";
  StackTraceCard: stackTraceCatalogEntry,
features/chat/chat-registry.tsx
  import StackTraceCard from "@/features/stack-trace/components/stack-trace-card";
  StackTraceCard: ({ props, loading }) => (
    <StackTraceCard error={props.error} frames={props.frames} language={props.language} source={props.source} suggestedFix={props.suggestedFix} streaming={loading} />
  ),
The card has no thinking steps, so it needs no entry in features/chat/chat-steps.ts.

4. Check it: run the dev server, open /chat and paste an error with its stack trace, like "Why does this crash? TypeError: Cannot read properties of undefined (reading 'map') at UserList (app/users/page.tsx:8:22)". Install the Diff card too, and the fix shows as a change to the file.

The model writes these props:
- error: string, the error's first line, e.g. "TypeError: Cannot read properties of undefined (reading 'map')"
- frames: { file: string, function: string | null, line: number | null, column: number | null }[], in the order the trace prints them (the card shows Python's newest call first too)
- language: string | null, e.g. "typescript" (null goes by the failing file's name)
- source: { code: string, firstLine: number | null } | null, the lines around the failing line when the user shared that file
- suggestedFix: string, the likely cause and fix in a sentence or two, with code in backticks

Docs: ${origin}/docs/stack-trace`;
}

function chatInstallPrompt(origin: string): string {
  return `Set up the genuicn chat in my Next.js app: a json-render chat where the model shows live cards (stock quotes and more) instead of plain text.

${chatSetup(origin)}

2. Check it: run the dev server and open /chat. With no cards turned on yet, the model answers in text.

3. Add cards: each genuicn card is one shadcn command plus one entry in each of features/chat/chat-catalog.ts, features/chat/chat-registry.tsx and features/chat/chat-steps.ts. For example, the Quote card:
npx shadcn@latest add ${origin}/r/quote.json
Its exact lines are in the Copy prompt on ${origin}/docs/quote.

Docs: ${origin}/docs/installation`;
}

function converterInstallPrompt(origin: string): string {
  return `Add the Converter card from genuicn to my Next.js app. It's a unit and currency converter (an amount in one unit or currency, what it is in another, fields the reader can change and a swap button, and for currencies today's rate with a 30-day trend) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/converter.json
It adds features/converter/ and app/api/exchange-rate/route.ts. Units (length, weight, volume and cooking measures, temperature, speed, area, data sizes, time) convert in the card with exact factors, so they need no request. Currency rates load from the route, which reads the European Central Bank's daily reference rates for 30 currencies through Frankfurter (no API key). Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { converterCatalogEntry } from "@/features/converter/converter-catalog";
  ConverterCard: converterCatalogEntry,
features/chat/chat-registry.tsx
  import ConverterCard from "@/features/converter/components/converter-card";
  ConverterCard: ({ props, loading }) => (
    <ConverterCard amount={props.amount} from={props.from} to={props.to} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { converterLookup } from "@/features/converter/converter-steps";
  ConverterCard: converterLookup,

4. Check it: run the dev server, open /chat and ask "How far is 5 miles in km?", then "What's 100 dollars in euros?" and "350°F in Celsius?".

The model only writes the card's props; the card does the math and fetches the rate itself:
- amount: number | null (null means 1)
- from: string, a unit symbol like "mi", "lb", "°F", "cup" or a currency code like "USD"
- to: string, written the same way

Docs: ${origin}/docs/converter`;
}

function newsInstallPrompt(origin: string): string {
  return `Add the News card from genuicn to my Next.js app. It's a live news card (the latest headlines on any topic, each with its site and when it came out, with a 24h/Week/Month switch) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/news.json
It adds features/news/ and app/api/news/route.ts. The route runs one Parallel web search (@parallel-web/ai-sdk-tools) for pages from the range, then a small AI Gateway model keeps the real, recent, distinct articles and checks their dates against the page text. Search and headlines are limited to the established outlets in features/news/news-sources.ts (about 100 news, business, tech, science, sports and entertainment sites, plus .gov), so the card never links to an unknown site; edit that list to add or remove sources. Add PARALLEL_API_KEY to .env.local (https://ai-sdk.dev/resources/tools/parallel) and keep AI_GATEWAY_API_KEY set; NEWS_MODEL is optional and defaults to anthropic/claude-haiku-5.5. Each lookup spends Parallel and model credits, so the route caches a topic for 10 minutes. Site icons load as plain <img> tags from www.google.com/s2/favicons: if my app sets a Content-Security-Policy, add it to img-src. Don't edit the API routes.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { newsCatalogEntry } from "@/features/news/news-catalog";
  NewsCard: newsCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveNewsCard } from "@/features/news/components/live-news-card";
  NewsCard: ({ props, loading }) => (
    <LiveNewsCard topic={props.topic || undefined} range={props.range ?? "week"} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { newsLookup } from "@/features/news/news-steps";
  NewsCard: newsLookup,

4. Check it: run the dev server, open /chat and ask "Any news about SpaceX Starship?", then "What happened in AI today?".

The model only writes the card's props; the card fetches the headlines itself:
- topic: string, a short search phrase, e.g. "SpaceX Starship"
- range: "day" | "week" | "month" | null (null means the past week)

Docs: ${origin}/docs/news`;
}

function recipeInstallPrompt(origin: string): string {
  return `Add the Recipe card from genuicn to my Next.js app. It's a live recipe card (real-time web search and recipe extraction with compact tabs for checkable scaled ingredients, step-by-step cooking mode with timers, per-serving nutrition facts, and a source link) that the chat's model can show.

${chatSetup(origin)}

2. Install the card:
npx shadcn@latest add ${origin}/r/recipe.json
It adds features/recipe/ and app/api/recipe/route.ts. The route searches the web in real time with Parallel (PARALLEL_API_KEY in .env.local) and extracts a real recipe page with a small AI Gateway model (RECIPE_MODEL, default anthropic/claude-haiku-5.5; uses AI_GATEWAY_API_KEY like chat). Don't edit the API route.

3. Turn the card on, one entry in each file, next to the CardGroup entry that is already there (keep it: it lets one reply show several cards):
features/chat/chat-catalog.ts
  import { recipeCatalogEntry } from "@/features/recipe/recipe-catalog";
  RecipeCard: recipeCatalogEntry,
features/chat/chat-registry.tsx
  import { LiveRecipeCard } from "@/features/recipe/components/live-recipe-card";
  RecipeCard: ({ props, loading }) => (
    <LiveRecipeCard dish={props.dish || undefined} servings={props.servings} streaming={loading} />
  ),
features/chat/chat-steps.ts (the reply's thinking steps for this card)
  import { recipeLookup } from "@/features/recipe/recipe-steps";
  RecipeCard: recipeLookup,

4. Check it: run the dev server, open /chat and ask "How do I make classic spaghetti carbonara?" or "Give me a buttermilk pancake recipe for 2".

The model only writes the card's props; the card searches the web and extracts the recipe itself:
- dish: string, e.g. "classic spaghetti carbonara"
- servings: number | null (requested serving count, or null for the recipe's default yield)

Docs: ${origin}/docs/recipe`;
}

export const INSTALL_PROMPTS = {
  "area-chart": areaChartInstallPrompt,
  "bar-chart": barChartInstallPrompt,
  candlestick: candlestickInstallPrompt,
  chat: chatInstallPrompt,
  "code-block": codeBlockInstallPrompt,
  converter: converterInstallPrompt,
  crypto: cryptoInstallPrompt,
  diff: diffInstallPrompt,
  "file-tree": fileTreeInstallPrompt,
  flights: flightsInstallPrompt,
  forecast: forecastInstallPrompt,
  "nba-cup": nbaCupInstallPrompt,
  news: newsInstallPrompt,
  "nfl-scoreboard": nflScoreboardInstallPrompt,
  "pie-chart": pieChartInstallPrompt,
  player: playerInstallPrompt,
  quote: quoteInstallPrompt,
  "radar-chart": radarChartInstallPrompt,
  "radial-chart": radialChartInstallPrompt,
  recipe: recipeInstallPrompt,
  scoreboard: scoreboardInstallPrompt,
  "stack-trace": stackTraceInstallPrompt,
  standings: standingsInstallPrompt,
  terminal: terminalInstallPrompt,
  weather: weatherInstallPrompt,
  "win-probability": winProbabilityInstallPrompt,
} satisfies Record<string, (origin: string) => string>;

export type InstallCard = keyof typeof INSTALL_PROMPTS;
