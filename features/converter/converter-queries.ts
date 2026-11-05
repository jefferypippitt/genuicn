import "server-only";
import { isCurrency } from "@/features/converter/converter-schema";
import type {
  Currency,
  ExchangeRateData,
  RatePoint,
} from "@/features/converter/converter-schema";

const FRANKFURTER = "https://api.frankfurter.dev/v1";
const HISTORY_DAYS = 30;
const MS_PER_DAY = 86_400_000;
const TIMEOUT_MS = 8000;

interface FrankfurterSeries {
  readonly base?: string;
  readonly end_date?: string;
  readonly rates?: Record<string, Record<string, number>>;
}

function isoDay(time: number): string {
  const date = new Date(time);
  return date.toISOString().slice(0, 10);
}

/**
Today's ECB reference rate for one currency in another, with the 30 days before it, from Frankfurter. It needs no key.
*/
export async function getExchangeRate(
  from: Currency,
  to: Currency
): Promise<ExchangeRateData> {
  if (from === to || !(isCurrency(from) && isCurrency(to))) {
    throw new Error("Pass two different currency codes.");
  }
  const start = isoDay(Date.now() - HISTORY_DAYS * MS_PER_DAY);
  const url = `${FRANKFURTER}/${start}..?${new URLSearchParams({ base: from, symbols: to })}`;
  const response = await fetch(url, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`Frankfurter answered ${response.status}.`);
  }
  const body = (await response.json()) as FrankfurterSeries;
  const history: RatePoint[] = Object.entries(body.rates ?? {})
    .map(([date, rates]) => ({ date, rate: rates[to] }))
    .filter(
      (point): point is RatePoint =>
        typeof point.rate === "number" && point.rate > 0
    )
    .toSorted((left, right) => left.date.localeCompare(right.date));
  const latest = history.at(-1);
  if (!latest) {
    throw new Error(`No rate from ${from} to ${to}.`);
  }
  return { date: latest.date, from, history, rate: latest.rate, to };
}
