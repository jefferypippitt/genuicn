"use client";

import { useEffect, useId, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import { CARD_FRAME as SHARED_CARD_FRAME } from "@/lib/card-frame";
import { cn } from "@/lib/utils";
import { loadExchangeRate } from "@/features/converter/converter-requests";
import {
  CURRENCIES,
  CURRENCY_CODES,
  formatMoney,
  formatRate,
  isCurrency,
  resolveConversion,
} from "@/features/converter/converter-schema";
import {
  CATEGORY_LABEL,
  convertUnits,
  formatAmount,
  temperatureFormula,
  unitName,
  unitsIn,
} from "@/features/converter/converter-units";
import type {
  Currency,
  ExchangeRateData,
} from "@/features/converter/converter-schema";
import type { Unit, UnitCategory } from "@/features/converter/converter-units";
import type { ReactNode } from "react";

const CARD_FRAME = `${SHARED_CARD_FRAME} w-full max-w-md`;

const FIELD =
  "bg-muted/40 focus-within:ring-ring flex h-14 items-center gap-2 rounded-xl border px-3 focus-within:ring-2";

const TRIGGER = "bg-background w-48 shrink-0";

const NUMBER =
  "min-w-0 flex-1 truncate font-mono text-2xl font-semibold tracking-tighter tabular-nums";

const CARD_LAYOUT = "flex flex-col gap-3";

/**
What the field holds before the reader types a number, which shows no result.
*/
const NOT_A_NUMBER = new Set(["", "-", "."]);

/**
The amount as typed: commas and spaces are fine, anything else that isn't a number shows no result.
*/
function parseAmount(text: string): number | null {
  const cleaned = text.replaceAll(/[\s,]/gu, "");
  if (NOT_A_NUMBER.has(cleaned)) {
    return null;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

/**
The amount as it first shows in the field: plain digits, so editing it never fights the formatting.
*/
function amountText(amount: number): string {
  return String(Number(amount.toPrecision(12)));
}

type RateState =
  | {
      readonly key: string;
      readonly status: "ready";
      readonly data: ExchangeRateData;
    }
  | {
      readonly key: string;
      readonly status: "error";
      readonly message: string;
    };

/**
Today's rate for a pair, loaded when the pair changes. The same currency on both sides is 1 with nothing to load.
*/
function useExchangeRate(from: Currency, to: Currency) {
  const [result, setResult] = useState<RateState | null>(null);
  const key = `${from}:${to}`;
  useEffect(() => {
    let isCancelled = false;
    const run = async () => {
      let next: RateState;
      try {
        next = { data: await loadExchangeRate(from, to), key, status: "ready" };
      } catch (error) {
        next = {
          key,
          message: Error.isError(error)
            ? error.message
            : "The rate didn't load.",
          status: "error",
        };
      }
      if (!isCancelled) {
        setResult(next);
      }
    };
    if (from !== to) {
      run();
    }
    return () => {
      isCancelled = true;
    };
  }, [key, from, to]);
  return result?.key === key ? result : null;
}

const SwapIcon = () => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    className="size-4"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m7 15 5 5 5-5" />
    <path d="M12 4v16" />
    <path d="m17 9-5-5-5 5" />
  </svg>
);

const SwapButton = ({ onSwap }: { readonly onSwap: () => void }) => (
  <div className="relative z-10 -my-3.5 flex justify-center">
    <button
      type="button"
      onClick={onSwap}
      aria-label="Swap the two sides"
      className="bg-background focus-visible:ring-ring text-muted-foreground hover:text-foreground flex size-8 items-center justify-center rounded-full border shadow-xs transition-colors outline-none focus-visible:ring-2"
    >
      <SwapIcon />
    </button>
  </div>
);

const AmountField = ({
  text,
  onText,
  children,
}: {
  readonly text: string;
  readonly onText: (text: string) => void;
  readonly children: ReactNode;
}) => {
  const id = useId();
  return (
    <div className={FIELD}>
      <input
        id={id}
        aria-label="Amount"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={text}
        onChange={(event) => onText(event.target.value)}
        className={cn(NUMBER, "bg-transparent outline-none")}
      />
      {children}
    </div>
  );
};

const ResultField = ({
  value,
  isPending = false,
  children,
}: {
  readonly value: string;
  readonly isPending?: boolean;
  readonly children: ReactNode;
}) => (
  <div className={cn(FIELD, "bg-background")}>
    {isPending ? (
      <span aria-hidden className="flex-1">
        <span className="bg-muted block h-7 w-32 animate-pulse rounded" />
      </span>
    ) : (
      <output aria-live="polite" className={NUMBER}>
        {value}
      </output>
    )}
    {children}
  </div>
);

const UnitSelect = ({
  label,
  value,
  units,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly units: readonly Unit[];
  readonly onChange: (id: string) => void;
}) => (
  <Select size="compact" value={value} onValueChange={onChange}>
    <SelectTrigger aria-label={label} className={TRIGGER} />
    <SelectContent>
      {units.map((unit, index) => (
        <SelectItem key={unit.id} value={unit.id} index={index}>
          {`${unit.symbol} · ${unit.plural}`}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const CurrencySelect = ({
  label,
  value,
  onChange,
}: {
  readonly label: string;
  readonly value: Currency;
  readonly onChange: (code: Currency) => void;
}) => (
  <Select
    size="compact"
    value={value}
    onValueChange={(code) => {
      if (isCurrency(code)) {
        onChange(code);
      }
    }}
  >
    <SelectTrigger aria-label={label} className={TRIGGER} />
    <SelectContent>
      {CURRENCY_CODES.map((code, index) => (
        <SelectItem key={code} value={code} index={index}>
          {`${code} · ${CURRENCIES[code]}`}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);

const Header = ({
  label,
  detail,
}: {
  readonly label: string;
  readonly detail?: string;
}) => (
  <header className="flex items-baseline justify-between gap-3">
    <p className="text-sm font-semibold">{label}</p>
    {detail ? (
      <p className="text-muted-foreground truncate text-xs">{detail}</p>
    ) : null}
  </header>
);

/**
Two units of one kind, converted in the card from their exact factors.
*/
const UnitConverter = ({
  category,
  initialAmount,
  initialFrom,
  initialTo,
  className,
}: {
  readonly className?: string;
  readonly category: UnitCategory;
  readonly initialAmount: number;
  readonly initialFrom: Unit;
  readonly initialTo: Unit;
}) => {
  const [text, setText] = useState(() => amountText(initialAmount));
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const units = unitsIn(category);
  const amount = parseAmount(text);
  const result = amount === null ? null : convertUnits(amount, from, to);
  const rule =
    (category === "temperature" && temperatureFormula(from, to)) ||
    `1 ${from.symbol} = ${formatAmount(convertUnits(1, from, to))} ${to.symbol}`;
  const pick = (id: string) => units.find((unit) => unit.id === id) ?? from;

  return (
    <section
      aria-label={
        amount === null || result === null
          ? `${CATEGORY_LABEL[category]} converter`
          : `${formatAmount(amount)} ${unitName(from, amount)} is ${formatAmount(result)} ${unitName(to, result)}`
      }
      className={cn(CARD_FRAME, CARD_LAYOUT, className)}
    >
      <Header label={CATEGORY_LABEL[category]} />
      <div className="flex flex-col gap-1">
        <AmountField text={text} onText={setText}>
          <UnitSelect
            label="From"
            value={from.id}
            units={units}
            onChange={(id) => setFrom(pick(id))}
          />
        </AmountField>
        <SwapButton
          onSwap={() => {
            setFrom(to);
            setTo(from);
          }}
        />
        <ResultField value={result === null ? "—" : formatAmount(result)}>
          <UnitSelect
            label="To"
            value={to.id}
            units={units}
            onChange={(id) => setTo(pick(id))}
          />
        </ResultField>
      </div>
      <p className="text-muted-foreground font-mono text-xs tabular-nums">
        {rule}
      </p>
    </section>
  );
};

const SPARK_WIDTH = 96;
const SPARK_HEIGHT = 24;

/**
The rate over the last 30 days as a small line, with how much it moved. A rate going up isn't good or bad, so the line stays neutral.
*/
const RateTrend = ({ data }: { readonly data: ExchangeRateData }) => {
  const rates = data.history.map((point) => point.rate);
  const [first] = rates;
  if (first === undefined || rates.length < 2) {
    return null;
  }
  const low = Math.min(...rates);
  const span = Math.max(...rates) - low || 1;
  const line = rates
    .map((rate, index) => {
      const x = (index / (rates.length - 1)) * SPARK_WIDTH;
      const y = SPARK_HEIGHT - 2 - ((rate - low) / span) * (SPARK_HEIGHT - 4);
      return `${index === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const change = ((data.rate - first) / first) * 100;
  const sign = change >= 0 ? "+" : "−";
  return (
    <div className="flex items-center gap-2">
      <svg
        aria-hidden
        viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
        className="text-foreground/70 h-6 w-24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d={line} />
      </svg>
      <span className="text-muted-foreground font-mono text-xs tabular-nums">
        {sign}
        {Math.abs(change).toFixed(2)}% in 30 days
      </span>
    </div>
  );
};

function rateDay(date: string): string {
  const noon = new Date(`${date}T12:00:00Z`);
  return noon.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/**
Two currencies, at today's ECB reference rate. Changing either one loads that pair's rate; swapping reuses the one it has.
*/
const CurrencyConverter = ({
  initialAmount,
  initialFrom,
  initialTo,
  className,
}: {
  readonly className?: string;
  readonly initialAmount: number;
  readonly initialFrom: Currency;
  readonly initialTo: Currency;
}) => {
  const [text, setText] = useState(() => amountText(initialAmount));
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const loaded = useExchangeRate(from, to);
  const isSame = from === to;
  const data = loaded?.status === "ready" ? loaded.data : null;
  const rate = isSame ? 1 : (data?.rate ?? null);
  const amount = parseAmount(text);
  const result = amount === null || rate === null ? null : amount * rate;

  return (
    <section
      aria-label={
        amount === null || result === null
          ? "Currency converter"
          : `${formatMoney(amount, from)} is ${formatMoney(result, to)}`
      }
      className={cn(CARD_FRAME, CARD_LAYOUT, className)}
    >
      <Header
        label={CATEGORY_LABEL.currency}
        detail={data ? `ECB rate, ${rateDay(data.date)}` : undefined}
      />
      <div className="flex flex-col gap-1">
        <AmountField text={text} onText={setText}>
          <CurrencySelect label="From" value={from} onChange={setFrom} />
        </AmountField>
        <SwapButton
          onSwap={() => {
            setFrom(to);
            setTo(from);
          }}
        />
        <ResultField
          value={result === null ? "—" : formatMoney(result, to)}
          isPending={!(isSame || loaded)}
        >
          <CurrencySelect label="To" value={to} onChange={setTo} />
        </ResultField>
      </div>
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        {loaded?.status === "error" ? (
          <p role="alert" className="text-muted-foreground text-xs">
            {loaded.message}
          </p>
        ) : (
          <p className="text-muted-foreground font-mono text-xs tabular-nums">
            {rate === null ? "" : `1 ${from} = ${formatRate(rate)} ${to}`}
          </p>
        )}
        {data ? <RateTrend data={data} /> : null}
      </div>
    </section>
  );
};

const ConverterSkeleton = ({ label }: { readonly label: string }) => (
  <output className={cn(CARD_FRAME, CARD_LAYOUT)}>
    <span className="sr-only">{label}</span>
    <div aria-hidden className="bg-muted h-5 w-20 animate-pulse rounded" />
    <div aria-hidden className="flex flex-col gap-2">
      <div className="bg-muted/60 h-14 animate-pulse rounded-xl" />
      <div className="bg-muted/60 h-14 animate-pulse rounded-xl" />
    </div>
    <div aria-hidden className="bg-muted h-4 w-40 animate-pulse rounded" />
  </output>
);

/**
A converter for chat replies: an amount in one unit or currency and what it is in another. The reader can change the amount, either side, or swap them, and the card answers at once.
*/
export default function ConverterCard({
  amount,
  from = "",
  to = "",
  streaming = false,
  className,
}: {
  /**
  Null or left out: 1.
  */
  readonly amount?: number | null;
  readonly from?: string;
  readonly to?: string;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  if (streaming || !from || !to) {
    return <ConverterSkeleton label="Writing the conversion" />;
  }
  const conversion = resolveConversion(from, to);
  if (conversion.kind === "unknown") {
    return (
      <div
        role="alert"
        className={cn(CARD_FRAME, "flex flex-col gap-1", className)}
      >
        <p className="text-sm font-semibold">
          Can&apos;t convert {from} to {to}
        </p>
        <p className="text-muted-foreground text-xs">{conversion.reason}</p>
      </div>
    );
  }
  const start =
    typeof amount === "number" && Number.isFinite(amount) ? amount : 1;
  // Keyed on the props, so a new conversion starts fresh instead of keeping the reader's edits.
  const key = `${start}|${from}|${to}`;
  return conversion.kind === "unit" ? (
    <UnitConverter
      key={key}
      category={conversion.category}
      initialAmount={start}
      initialFrom={conversion.from}
      initialTo={conversion.to}
      className={className}
    />
  ) : (
    <CurrencyConverter
      key={key}
      initialAmount={start}
      initialFrom={conversion.from}
      initialTo={conversion.to}
      className={className}
    />
  );
}
