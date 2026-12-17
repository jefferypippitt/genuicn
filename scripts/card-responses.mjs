import { setTimeout } from "node:timers/promises";

const QUOTE_RANGES = ["1d", "1w", "1m", "1y"];
const CANDLESTICK_RANGES = ["1d", "1w", "1m", "6m", "1y"];
const NEWS_RANGES = ["day", "week", "month"];
/**
The currencies Frankfurter has a rate for; any other side of a conversion is a unit, which needs no request.
*/
const CURRENCIES = new Set([
  "AUD",
  "BRL",
  "CAD",
  "CHF",
  "CNY",
  "CZK",
  "DKK",
  "EUR",
  "GBP",
  "HKD",
  "HUF",
  "IDR",
  "ILS",
  "INR",
  "ISK",
  "JPY",
  "KRW",
  "MXN",
  "MYR",
  "NOK",
  "NZD",
  "PHP",
  "PLN",
  "RON",
  "SEK",
  "SGD",
  "THB",
  "TRY",
  "USD",
  "ZAR",
]);
const CRYPTO_RANGES = ["24h", "1w", "1m", "1y", "all"];
const AREA_CHART_RANGES = ["10y", "25y", "50y", "max"];
const MAX_COMPARE = 6;
const MIN_COMPARE = 2;
const MIN_BARS = 2;
const MAX_BARS = 12;
const DEFAULT_BARS = 8;

function barLimit(value) {
  return typeof value !== "number" || !Number.isFinite(value)
    ? DEFAULT_BARS
    : Math.min(Math.max(Math.round(value), MIN_BARS), MAX_BARS);
}

function compareSubjects(value) {
  if (!Array.isArray(value)) {
    return [];
  }
  const subjects = [
    ...new Set(
      value
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    ),
  ].filter((_, index) => index < MAX_COMPARE);
  return subjects.length >= MIN_COMPARE ? subjects : [];
}
const BUSY = 503;
const BUSY_WAIT_SECONDS = 20;
const BUSY_RETRIES = 3;
const BUSY_WAITS_SECONDS = Array.from(
  { length: BUSY_RETRIES },
  () => BUSY_WAIT_SECONDS
);
const MS_PER_SECOND = 1000;

function areaChartSubject({ topic, place }) {
  if (typeof topic === "string" && topic) {
    return topic;
  }
  return typeof place === "string" && place ? place : "";
}

/**
The one URL a card that only takes a free-text topic loads from.
*/
function topicUrls(route, topic) {
  return typeof topic === "string" && topic.trim()
    ? [`${route}?${new URLSearchParams({ topic: topic.trim() })}`]
    : [];
}

/**
The one URL a place card loads: the Weather card's conditions or the Forecast card's hours and days.
*/
function placeUrls(route, location, units) {
  if (!(typeof location === "string" && location)) {
    return [];
  }
  const parameters = new URLSearchParams({ location });
  if (units) {
    parameters.set("units", units);
  }
  return [`${route}?${parameters}`];
}

// Keys are the catalog's component names, so they stay PascalCase.
/* eslint-disable sonarjs/function-name */
const CARD_URLS = {
  AreaChartCard: ({ topic, place, compare }) => {
    const subject = areaChartSubject({ place, topic });
    if (!subject) {
      return [];
    }
    const subjects = compareSubjects(compare);
    if (subjects.length >= MIN_COMPARE) {
      const parameters = new URLSearchParams({ range: "max", topic: subject });
      for (const name of subjects) {
        parameters.append("compare", name);
      }
      return [`/api/area-chart?${parameters}`];
    }
    return AREA_CHART_RANGES.map(
      (range) =>
        `/api/area-chart?topic=${encodeURIComponent(subject)}&range=${range}`
    );
  },
  BarChartCard: ({ topic, limit }) => {
    if (!(typeof topic === "string" && topic.trim())) {
      return [];
    }
    const parameters = new URLSearchParams({
      limit: String(barLimit(limit)),
      topic: topic.trim(),
    });
    return [`/api/bar-chart?${parameters}`];
  },
  BoardingPass: ({ flight, date }) => {
    if (!(typeof flight === "string" && flight)) {
      return [];
    }
    const parameters = new URLSearchParams({ flight });
    if (date) {
      parameters.set("date", date);
    }
    return [`/api/flights?${parameters}`];
  },
  CandlestickCard: ({ ticker }) =>
    typeof ticker === "string" && ticker
      ? CANDLESTICK_RANGES.map(
          (range) =>
            `/api/candlestick?${new URLSearchParams({ range, ticker })}`
        )
      : [],
  ConverterCard: ({ from, to }) => {
    const pair = [from, to].map((code) =>
      typeof code === "string" ? code.trim().toUpperCase() : ""
    );
    const [base, quote] = pair;
    return base !== quote && pair.every((code) => CURRENCIES.has(code))
      ? [`/api/exchange-rate?${new URLSearchParams({ from: base, to: quote })}`]
      : [];
  },
  CryptoCard: ({ symbol }) =>
    typeof symbol === "string" && symbol
      ? CRYPTO_RANGES.map(
          (range) =>
            `/api/crypto?symbol=${encodeURIComponent(symbol)}&range=${range}`
        )
      : [],
  ForecastCard: ({ location, units }) =>
    placeUrls("/api/forecast", location, units),
  NbaCupCard: ({ group }) =>
    typeof group === "string" && group
      ? [`/api/nba-cup?group=${encodeURIComponent(group)}`]
      : [],
  // Every range, so the replayed card's switch works without a live search.
  NewsCard: ({ topic }) =>
    typeof topic === "string" && topic.trim()
      ? NEWS_RANGES.map(
          (range) =>
            `/api/news?${new URLSearchParams({ range, topic: topic.trim() })}`
        )
      : [],
  NflScoreboardCard: ({ team, date }) => {
    if (!(typeof team === "string" && team)) {
      return [];
    }
    const parameters = new URLSearchParams({ team });
    if (date) {
      parameters.set("date", date);
    }
    return [`/api/nfl-scoreboard?${parameters}`];
  },
  PieChartCard: ({ topic }) => topicUrls("/api/pie-chart", topic),
  PlayerCard: ({ players }) =>
    Array.isArray(players)
      ? players
          .filter((player) => typeof player === "string" && player)
          .map((player) => `/api/player?${new URLSearchParams({ player })}`)
      : [],
  QuoteCard: ({ ticker }) =>
    typeof ticker === "string" && ticker
      ? QUOTE_RANGES.map(
          (range) =>
            `/api/quote?ticker=${encodeURIComponent(ticker)}&range=${range}`
        )
      : [],
  RadarChartCard: ({ topic }) => topicUrls("/api/radar-chart", topic),
  RadialChartCard: ({ topic }) => topicUrls("/api/radial-chart", topic),
  RecipeCard: ({ dish }) =>
    typeof dish === "string" && dish.trim()
      ? [`/api/recipe?${new URLSearchParams({ dish: dish.trim() })}`]
      : [],
  ScoreboardCard: ({ team, date }) => {
    if (!(typeof team === "string" && team)) {
      return [];
    }
    const parameters = new URLSearchParams({ team });
    if (date) {
      parameters.set("date", date);
    }
    return [`/api/scoreboard?${parameters}`];
  },
  StandingsCard: ({ conference }) =>
    conference === "east" || conference === "west"
      ? [`/api/standings?conference=${conference}`]
      : [],
  WeatherCard: ({ location, units }) =>
    placeUrls("/api/weather", location, units),
  WinProbabilityCard: ({ team, date }) => {
    if (!(typeof team === "string" && team)) {
      return [];
    }
    const parameters = new URLSearchParams({ team });
    if (date) {
      parameters.set("date", date);
    }
    return [`/api/win-probability?${parameters}`];
  },
};
/* eslint-enable sonarjs/function-name */

function cardUrls(recording) {
  const elements = new Map();
  for (const { chunks } of recording.turns) {
    for (const { chunk } of chunks) {
      const patch = chunk.type === "data-spec" ? chunk.data?.patch : null;
      if (patch?.value?.type in CARD_URLS) {
        elements.set(patch.path, patch.value);
      }
    }
  }
  return [...elements.values()].flatMap(({ type, props }) =>
    CARD_URLS[type](props ?? {})
  );
}

/**
Waits out a busy upstream (a 503, like CoinGecko rate-limiting) a few times before giving up.
*/
async function fetchPatiently(url) {
  let response = await fetch(url);
  for (const seconds of BUSY_WAITS_SECONDS) {
    if (response.status !== BUSY) {
      break;
    }
    console.log(`${url} is busy, waiting ${seconds}s…`);
    // eslint-disable-next-line no-await-in-loop -- each retry waits for the one before it
    await setTimeout(seconds * MS_PER_SECOND);
    // eslint-disable-next-line no-await-in-loop -- each retry waits for the one before it
    response = await fetch(url);
  }
  return response;
}

export async function fetchCardResponses(recording, origin) {
  const responses = {};
  for (const url of new Set(cardUrls(recording))) {
    // eslint-disable-next-line no-await-in-loop -- one request at a time is gentler on the upstream services
    const response = await fetchPatiently(`${origin}${url}`);
    if (!response.ok) {
      throw new Error(`${url} answered ${response.status}.`);
    }
    responses[url] = await response.json();
  }
  return responses;
}
