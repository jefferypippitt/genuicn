import {
  CATEGORY_LABEL,
  convertUnits,
  findUnit,
  formatAmount,
  unitName,
} from "@/features/converter/converter-units";
import type { Unit, UnitCategory } from "@/features/converter/converter-units";

/**
The currencies the European Central Bank publishes a daily reference rate for, which is every currency Frankfurter knows.
*/
export const CURRENCIES = {
  AUD: "Australian dollar",
  BRL: "Brazilian real",
  CAD: "Canadian dollar",
  CHF: "Swiss franc",
  CNY: "Chinese yuan",
  CZK: "Czech koruna",
  DKK: "Danish krone",
  EUR: "Euro",
  GBP: "British pound",
  HKD: "Hong Kong dollar",
  HUF: "Hungarian forint",
  IDR: "Indonesian rupiah",
  ILS: "Israeli shekel",
  INR: "Indian rupee",
  ISK: "Icelandic króna",
  JPY: "Japanese yen",
  KRW: "South Korean won",
  MXN: "Mexican peso",
  MYR: "Malaysian ringgit",
  NOK: "Norwegian krone",
  NZD: "New Zealand dollar",
  PHP: "Philippine peso",
  PLN: "Polish złoty",
  RON: "Romanian leu",
  SEK: "Swedish krona",
  SGD: "Singapore dollar",
  THB: "Thai baht",
  TRY: "Turkish lira",
  USD: "US dollar",
  ZAR: "South African rand",
} as const;
export type Currency = keyof typeof CURRENCIES;

export const CURRENCY_CODES = Object.keys(CURRENCIES) as Currency[];

/**
What people write for the big currencies instead of their codes. "Pound" means sterling only next to another currency; beside a unit it is the weight.
*/
const CURRENCY_NAMES: Record<string, Currency> = {
  $: "USD",
  dollar: "USD",
  dollars: "USD",
  euro: "EUR",
  euros: "EUR",
  peso: "MXN",
  pesos: "MXN",
  pound: "GBP",
  pounds: "GBP",
  rupee: "INR",
  rupees: "INR",
  sterling: "GBP",
  yen: "JPY",
  yuan: "CNY",
  "£": "GBP",
  "¥": "JPY",
  "€": "EUR",
};

export function isCurrency(code: string): code is Currency {
  return Object.hasOwn(CURRENCIES, code);
}

function findCurrency(
  text: string,
  { byName }: { byName: boolean }
): Currency | null {
  const trimmed = text.trim();
  const code = trimmed.toUpperCase();
  if (isCurrency(code)) {
    return code;
  }
  return byName ? (CURRENCY_NAMES[trimmed.toLowerCase()] ?? null) : null;
}

export type Conversion =
  | {
      readonly kind: "unit";
      readonly category: UnitCategory;
      readonly from: Unit;
      readonly to: Unit;
    }
  | {
      readonly kind: "currency";
      readonly from: Currency;
      readonly to: Currency;
    }
  | { readonly kind: "unknown"; readonly reason: string };

/**
What the model's `from` and `to` name: two units of one kind, two currencies, or something the card can't convert, with the reason. Codes win over names, so "CAD" is a currency, and a currency name like "pounds" counts only when the other side is a currency.
*/
export function resolveConversion(from: string, to: string): Conversion {
  const strictFrom = findCurrency(from, { byName: false });
  const strictTo = findCurrency(to, { byName: false });
  const isMoney = Boolean(strictFrom ?? strictTo);
  const currencyFrom = strictFrom ?? findCurrency(from, { byName: isMoney });
  const currencyTo = strictTo ?? findCurrency(to, { byName: isMoney });
  if (currencyFrom && currencyTo) {
    return { from: currencyFrom, kind: "currency", to: currencyTo };
  }
  if (currencyFrom || currencyTo) {
    const other = currencyFrom ? to : from;
    return {
      kind: "unknown",
      reason: `There's no daily rate for ${other.trim().toUpperCase()}. The card has the euro reference rates the European Central Bank publishes for ${CURRENCY_CODES.length} currencies.`,
    };
  }
  const fromUnit = findUnit(from);
  const toUnit = findUnit(to);
  if (!(fromUnit && toUnit)) {
    const missing = fromUnit ? to : from;
    return {
      kind: "unknown",
      reason: `"${missing.trim()}" isn't a unit or currency the card knows.`,
    };
  }
  if (fromUnit.category !== toUnit.category) {
    return {
      kind: "unknown",
      reason: `${fromUnit.plural} measure ${CATEGORY_LABEL[fromUnit.category].toLowerCase()} and ${toUnit.plural} measure ${CATEGORY_LABEL[toUnit.category].toLowerCase()}, so one can't become the other.`,
    };
  }
  return {
    category: fromUnit.category,
    from: fromUnit,
    kind: "unit",
    to: toUnit,
  };
}

export interface RatePoint {
  /**
  The banking day, YYYY-MM-DD.
  */
  readonly date: string;
  readonly rate: number;
}

/**
One currency in another: today's rate and the 30 days before it, from the ECB's reference rates.
*/
export interface ExchangeRateData {
  readonly from: Currency;
  readonly to: Currency;
  readonly rate: number;
  /**
  The banking day the rate is from, YYYY-MM-DD. The ECB publishes once a working day, around 16:00 CET, so it can be a day or a weekend behind.
  */
  readonly date: string;
  readonly history: readonly RatePoint[];
}

/**
The same rate the other way round, so swapping the currencies needs no new request.
*/
export function invertRate(data: ExchangeRateData): ExchangeRateData {
  return {
    date: data.date,
    from: data.to,
    history: data.history.map((point) => ({
      date: point.date,
      rate: 1 / point.rate,
    })),
    rate: 1 / data.rate,
    to: data.from,
  };
}

export function formatMoney(value: number, currency: Currency): string {
  const format = new Intl.NumberFormat("en-US", {
    currency,
    currencyDisplay: "narrowSymbol",
    style: "currency",
  });
  return format.format(value);
}

const RATE_FORMAT = new Intl.NumberFormat("en-US", {
  maximumSignificantDigits: 5,
});

/**
A rate with enough digits to be useful whichever way round it is: 0.8876, 158.25, 1.1267.
*/
export function formatRate(rate: number): string {
  return RATE_FORMAT.format(rate);
}

/**
The card in one sentence, for screen readers and the model: "5 miles is 8.04672 kilometers."
*/
export function summarizeUnits(amount: number, from: Unit, to: Unit): string {
  const result = convertUnits(amount, from, to);
  return `${formatAmount(amount)} ${unitName(from, amount)} is ${formatAmount(result)} ${unitName(to, result)}.`;
}
