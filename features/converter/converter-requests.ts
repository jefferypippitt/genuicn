import { invertRate } from "@/features/converter/converter-schema";
import type {
  Currency,
  ExchangeRateData,
} from "@/features/converter/converter-schema";

/**
One request per currency pair, shared by every card that asks within an hour, the same time the API route caches for.
*/
const sharedRateRequests = new Map<
  string,
  { expiresAt: number; rate: Promise<ExchangeRateData> }
>();
const REUSE_MS = 3_600_000;

function rateKey(from: Currency, to: Currency) {
  return `${from}:${to}`;
}

async function fetchExchangeRate(from: Currency, to: Currency) {
  const response = await fetch(
    `/api/exchange-rate?${new URLSearchParams({ from, to })}`
  );
  const body = (await response.json()) as ExchangeRateData | { error: string };
  if (!response.ok || "error" in body) {
    throw new Error(
      "error" in body
        ? body.error
        : `Exchange rate request failed: ${response.status}`
    );
  }
  return body;
}

async function requestExchangeRate(key: string, from: Currency, to: Currency) {
  try {
    return await fetchExchangeRate(from, to);
  } catch (error) {
    sharedRateRequests.delete(key);
    throw error;
  }
}

async function invertedRate(rate: Promise<ExchangeRateData>) {
  return invertRate(await rate);
}

export function loadExchangeRate(from: Currency, to: Currency) {
  const key = rateKey(from, to);
  const hit = sharedRateRequests.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.rate;
  }
  // The pair the other way round is the same answer inverted, so a swap never waits.
  const reverse = sharedRateRequests.get(`${to}:${from}`);
  if (reverse && Date.now() < reverse.expiresAt) {
    const rate = invertedRate(reverse.rate);
    sharedRateRequests.set(key, { expiresAt: reverse.expiresAt, rate });
    return rate;
  }
  const rate = requestExchangeRate(key, from, to);
  sharedRateRequests.set(key, { expiresAt: Date.now() + REUSE_MS, rate });
  return rate;
}

/**
Seeds the cache with saved data, so a replayed chat shows the rate it recorded.
*/
export function primeExchangeRate(data: ExchangeRateData) {
  sharedRateRequests.set(rateKey(data.from, data.to), {
    expiresAt: Infinity,
    rate: Promise.resolve(data),
  });
}
