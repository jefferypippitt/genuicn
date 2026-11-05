import { describe, expect, it } from "vitest";
import {
  invertRate,
  resolveConversion,
} from "@/features/converter/converter-schema";
import {
  convertUnits,
  findUnit,
  formatAmount,
  temperatureFormula,
} from "@/features/converter/converter-units";
import type { Unit } from "@/features/converter/converter-units";

function unit(name: string): Unit {
  const found = findUnit(name);
  if (!found) {
    throw new Error(`No unit ${name}`);
  }
  return found;
}

describe(convertUnits, () => {
  it.each([
    [5, "mi", "km", 8.04672],
    [1, "lb", "kg", 0.45359237],
    [212, "°F", "°C", 100],
    [0, "c", "k", 273.15],
    [1, "gal", "l", 3.785411784],
    [1, "GiB", "MB", 1073.741824],
    [60, "mph", "km/h", 96.56064],
  ])("converts %d %s to %s", (amount, from, to, expected) => {
    expect(convertUnits(amount, unit(from), unit(to))).toBeCloseTo(expected, 9);
  });
});

describe(findUnit, () => {
  it.each([
    ["Kilometres", "km"],
    ["fl oz", "floz"],
    ["degrees Fahrenheit", "f"],
    ["lbs", "lb"],
  ])("reads %j as %s", (name, id) => {
    expect(findUnit(name)?.id).toBe(id);
  });
});

describe(resolveConversion, () => {
  it("treats codes as currencies", () => {
    expect(resolveConversion("usd", "EUR")).toMatchObject({
      from: "USD",
      kind: "currency",
      to: "EUR",
    });
  });

  it("reads pounds as sterling next to a currency and as weight next to a unit", () => {
    expect(resolveConversion("pounds", "USD")).toMatchObject({
      from: "GBP",
      kind: "currency",
    });
    expect(resolveConversion("pounds", "kg")).toMatchObject({ kind: "unit" });
  });

  it("explains a currency the ECB doesn't publish", () => {
    const conversion = resolveConversion("USD", "NGN");

    expect(conversion.kind).toBe("unknown");
  });

  it("refuses units of different kinds", () => {
    expect(resolveConversion("kg", "km")).toMatchObject({ kind: "unknown" });
  });
});

describe(invertRate, () => {
  it("turns a pair round", () => {
    const inverted = invertRate({
      date: "2026-11-04",
      from: "USD",
      history: [{ date: "2026-11-04", rate: 0.8 }],
      rate: 0.8,
      to: "EUR",
    });

    expect(inverted).toMatchObject({ from: "EUR", rate: 1.25, to: "USD" });
  });
});

describe(formatAmount, () => {
  it.each([
    [8.04672, "8.04672"],
    [1_609_344, "1,609,344"],
    [96.56064, "96.5606"],
    [0.00000012, "1.2e-7"],
  ])("writes %d as %s", (value, expected) => {
    expect(formatAmount(value)).toBe(expected);
  });
});

describe(temperatureFormula, () => {
  it("gives the rule between two scales, and nothing for the same one", () => {
    const celsius = findUnit("C") as Unit;
    const fahrenheit = findUnit("F") as Unit;

    expect(temperatureFormula(fahrenheit, celsius)).toBe(
      "°C = (°F − 32) × 5/9"
    );
    expect(temperatureFormula(celsius, celsius)).toBe("");
  });
});
