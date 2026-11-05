import { listOf } from "@/features/chat/lookup";
import { loadExchangeRate } from "@/features/converter/converter-requests";
import { resolveConversion } from "@/features/converter/converter-schema";
import { formatAmount } from "@/features/converter/converter-units";
import type { CardLookup } from "@/features/chat/lookup";

function propertiesOf(properties: Record<string, unknown>) {
  return {
    amount: typeof properties.amount === "number" ? properties.amount : 1,
    from: typeof properties.from === "string" ? properties.from.trim() : "",
    to: typeof properties.to === "string" ? properties.to.trim() : "",
  };
}

const NIST = {
  href: "https://www.nist.gov/pml/owm/metric-si/unit-conversion",
  label: "nist.gov",
};
const FRANKFURTER = {
  href: "https://frankfurter.dev/",
  label: "frankfurter.dev",
};

export const converterLookup: CardLookup = {
  intent: (conversions) => `Converting ${listOf(conversions)}`,
  load: (properties) => {
    const { from, to } = propertiesOf(properties);
    const conversion = resolveConversion(from, to);
    // Units convert in the card from fixed factors; only money needs a rate.
    return conversion.kind === "currency" && conversion.from !== conversion.to
      ? loadExchangeRate(conversion.from, conversion.to)
      : Promise.resolve(null);
  },
  sources: (properties) => {
    const { from, to } = propertiesOf(properties);
    return [
      resolveConversion(from, to).kind === "currency" ? FRANKFURTER : NIST,
    ];
  },
  subject: (properties) => {
    const { amount, from, to } = propertiesOf(properties);
    return from && to ? `${formatAmount(amount)} ${from} to ${to}` : null;
  },
};
