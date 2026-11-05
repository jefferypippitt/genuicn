import { z } from "zod";

export const converterCatalogEntry = {
  description:
    "A converter: an amount in one unit or currency and what it is in another, with fields the user can change. Units are worked out exactly in the card: length, weight, volume (including cooking measures), temperature, speed, area, data sizes and time. Currencies use today's European Central Bank rate, with the last 30 days. Use it for any conversion question: miles to km, °F to °C, cups to mL, GB to MB, how much 100 dollars is in euros, the exchange rate between two currencies. Never state the converted number yourself; the card shows it.",
  props: z.object({
    amount: z
      .number()
      .nullable()
      .describe("The amount to convert. Null for 1, like a plain rate."),
    from: z
      .string()
      .describe(
        "What the amount is in: a unit symbol like mi, km, lb, kg, °F, cup, floz, mph, GB, or a three-letter currency code like USD."
      ),
    to: z
      .string()
      .describe(
        'What to convert it to, written the same way. For a currency with no code given ("in euros"), use its code.'
      ),
  }),
};
