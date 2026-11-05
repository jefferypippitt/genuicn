export const UNIT_CATEGORIES = [
  "length",
  "mass",
  "volume",
  "temperature",
  "speed",
  "area",
  "data",
  "time",
] as const;
export type UnitCategory = (typeof UNIT_CATEGORIES)[number];

export const CATEGORY_LABEL: Record<UnitCategory | "currency", string> = {
  area: "Area",
  currency: "Currency",
  data: "Data",
  length: "Length",
  mass: "Weight",
  speed: "Speed",
  temperature: "Temperature",
  time: "Time",
  volume: "Volume",
};

export interface Unit {
  readonly id: string;
  readonly category: UnitCategory;
  readonly symbol: string;
  readonly singular: string;
  readonly plural: string;
  /**
  How many of the category's base unit one of this unit is (meters, kilograms, liters, meters per second, square meters, bytes, seconds). Temperature converts by formula instead.
  */
  readonly factor: number;
  /**
  Other ways people and models write it, lower case and without spaces.
  */
  readonly aliases: readonly string[];
}

type UnitRow = readonly [
  id: string,
  symbol: string,
  singular: string,
  plural: string,
  factor: number,
  aliases: readonly string[],
];

/**
Every factor is the exact definition (NIST SP 811 and the 1959 international yard and pound); US customary volumes are the US, not imperial, ones.
*/
const TABLE: Record<UnitCategory, readonly UnitRow[]> = {
  area: [
    ["cm2", "cm²", "square centimeter", "square centimeters", 1e-4, ["sqcm"]],
    ["m2", "m²", "square meter", "square meters", 1, ["sqm", "squaremetre"]],
    ["km2", "km²", "square kilometer", "square kilometers", 1e6, ["sqkm"]],
    ["ha", "ha", "hectare", "hectares", 1e4, []],
    ["ac", "ac", "acre", "acres", 4046.8564224, []],
    ["ft2", "ft²", "square foot", "square feet", 0.09290304, ["sqft"]],
    ["mi2", "mi²", "square mile", "square miles", 2_589_988.110336, ["sqmi"]],
  ],
  data: [
    ["bit", "bit", "bit", "bits", 0.125, []],
    ["byte", "B", "byte", "bytes", 1, ["b"]],
    ["kb", "KB", "kilobyte", "kilobytes", 1e3, []],
    ["mb", "MB", "megabyte", "megabytes", 1e6, []],
    ["gb", "GB", "gigabyte", "gigabytes", 1e9, []],
    ["tb", "TB", "terabyte", "terabytes", 1e12, []],
    ["kib", "KiB", "kibibyte", "kibibytes", 1024, []],
    ["mib", "MiB", "mebibyte", "mebibytes", 1024 ** 2, []],
    ["gib", "GiB", "gibibyte", "gibibytes", 1024 ** 3, []],
    ["tib", "TiB", "tebibyte", "tebibytes", 1024 ** 4, []],
  ],
  length: [
    ["mm", "mm", "millimeter", "millimeters", 0.001, ["millimetre"]],
    ["cm", "cm", "centimeter", "centimeters", 0.01, ["centimetre"]],
    ["m", "m", "meter", "meters", 1, ["metre"]],
    ["km", "km", "kilometer", "kilometers", 1000, ["kilometre", "kms"]],
    ["in", "in", "inch", "inches", 0.0254, ['"']],
    ["ft", "ft", "foot", "feet", 0.3048, ["'"]],
    ["yd", "yd", "yard", "yards", 0.9144, []],
    ["mi", "mi", "mile", "miles", 1609.344, []],
    ["nmi", "nmi", "nautical mile", "nautical miles", 1852, []],
  ],
  mass: [
    ["mg", "mg", "milligram", "milligrams", 1e-6, ["milligramme"]],
    ["g", "g", "gram", "grams", 0.001, ["gramme"]],
    ["kg", "kg", "kilogram", "kilograms", 1, ["kilo", "kilos", "kgs"]],
    ["t", "t", "metric ton", "metric tons", 1000, ["tonne", "metricton"]],
    ["oz", "oz", "ounce", "ounces", 0.028349523125, []],
    ["lb", "lb", "pound", "pounds", 0.45359237, ["lbs"]],
    ["st", "st", "stone", "stone", 6.35029318, ["stones"]],
    ["ton", "ton", "US ton", "US tons", 907.18474, ["shortton", "uston"]],
  ],
  speed: [
    ["mps", "m/s", "meter per second", "meters per second", 1, ["m/s"]],
    [
      "kph",
      "km/h",
      "kilometer per hour",
      "kilometers per hour",
      1 / 3.6,
      ["km/h", "kmh", "kmph"],
    ],
    ["mph", "mph", "mile per hour", "miles per hour", 0.44704, ["mi/h"]],
    ["kn", "kn", "knot", "knots", 1852 / 3600, ["kt", "kts"]],
  ],
  temperature: [
    [
      "c",
      "°C",
      "degree Celsius",
      "degrees Celsius",
      1,
      ["°c", "celsius", "centigrade"],
    ],
    [
      "f",
      "°F",
      "degree Fahrenheit",
      "degrees Fahrenheit",
      1,
      ["°f", "fahrenheit"],
    ],
    ["k", "K", "kelvin", "kelvins", 1, ["kelvin"]],
  ],
  time: [
    ["ms", "ms", "millisecond", "milliseconds", 0.001, []],
    ["s", "s", "second", "seconds", 1, ["sec", "secs"]],
    ["min", "min", "minute", "minutes", 60, ["mins"]],
    ["h", "h", "hour", "hours", 3600, ["hr", "hrs"]],
    ["d", "d", "day", "days", 86_400, []],
    ["wk", "wk", "week", "weeks", 604_800, []],
    ["yr", "yr", "year", "years", 31_557_600, ["y"]],
  ],
  volume: [
    ["ml", "mL", "milliliter", "milliliters", 0.001, ["millilitre", "cc"]],
    ["l", "L", "liter", "liters", 1, ["litre", "litres"]],
    ["m3", "m³", "cubic meter", "cubic meters", 1000, ["cubicmetre"]],
    ["tsp", "tsp", "teaspoon", "teaspoons", 0.00492892159375, []],
    ["tbsp", "tbsp", "tablespoon", "tablespoons", 0.01478676478125, []],
    [
      "floz",
      "fl oz",
      "fluid ounce",
      "fluid ounces",
      0.0295735295625,
      ["fl.oz"],
    ],
    ["cup", "cup", "cup", "cups", 0.2365882365, []],
    ["pt", "pt", "pint", "pints", 0.473176473, []],
    ["qt", "qt", "quart", "quarts", 0.946352946, []],
    ["gal", "gal", "gallon", "gallons", 3.785411784, ["usgal"]],
    [
      "impgal",
      "imp gal",
      "imperial gallon",
      "imperial gallons",
      4.54609,
      ["ukgal"],
    ],
  ],
};

export const UNITS: readonly Unit[] = UNIT_CATEGORIES.flatMap((category) =>
  TABLE[category].map(([id, symbol, singular, plural, factor, aliases]) => ({
    aliases,
    category,
    factor,
    id,
    plural,
    singular,
    symbol,
  }))
);

function squeeze(text: string): string {
  return text.trim().toLowerCase().replaceAll(/\s+/gu, "");
}

const BY_NAME = new Map<string, Unit>();
for (const unit of UNITS) {
  for (const name of [
    unit.id,
    unit.symbol,
    unit.singular,
    unit.plural,
    ...unit.aliases,
  ]) {
    const key = squeeze(name);
    if (!BY_NAME.has(key)) {
      BY_NAME.set(key, unit);
    }
  }
}

const BRITISH_ENDING = /re$/u;
const PLURAL_ENDING = /s$/u;

/**
A unit by any of its names. Plurals and British spellings the table doesn't list (kilometres, litres) fall back to the singular and the US spelling.
*/
export function findUnit(name: string | null | undefined): Unit | null {
  if (!name) {
    return null;
  }
  const key = squeeze(name);
  const singular = key.replace(PLURAL_ENDING, "");
  for (const candidate of [
    key,
    singular,
    singular.replace(BRITISH_ENDING, "er"),
  ]) {
    const unit = BY_NAME.get(candidate);
    if (unit) {
      return unit;
    }
  }
  return null;
}

export function unitsIn(category: UnitCategory): readonly Unit[] {
  return UNITS.filter((unit) => unit.category === category);
}

const ZERO_CELSIUS_IN_KELVIN = 273.15;
const FAHRENHEIT_PER_CELSIUS = 1.8;
const FAHRENHEIT_AT_ZERO_CELSIUS = 32;

function toCelsius(value: number, unit: string): number {
  if (unit === "f") {
    return (value - FAHRENHEIT_AT_ZERO_CELSIUS) / FAHRENHEIT_PER_CELSIUS;
  }
  return unit === "k" ? value - ZERO_CELSIUS_IN_KELVIN : value;
}

function fromCelsius(value: number, unit: string): number {
  if (unit === "f") {
    return value * FAHRENHEIT_PER_CELSIUS + FAHRENHEIT_AT_ZERO_CELSIUS;
  }
  return unit === "k" ? value + ZERO_CELSIUS_IN_KELVIN : value;
}

const TEMPERATURE_FORMULAS: Readonly<Record<string, string>> = {
  "c:f": "°F = °C × 9/5 + 32",
  "c:k": "K = °C + 273.15",
  "f:c": "°C = (°F − 32) × 5/9",
  "f:k": "K = (°F − 32) × 5/9 + 273.15",
  "k:c": "°C = K − 273.15",
  "k:f": "°F = (K − 273.15) × 9/5 + 32",
};

/**
How one temperature scale becomes another, since temperatures have an offset and a "1 °F = …" line would mislead. Empty for the same scale.
*/
export function temperatureFormula(from: Unit, to: Unit): string {
  return TEMPERATURE_FORMULAS[`${from.id}:${to.id}`] ?? "";
}

/**
The amount in `from` expressed in `to`. Both units must be in the same category.
*/
export function convertUnits(amount: number, from: Unit, to: Unit): number {
  return from.category === "temperature"
    ? fromCelsius(toCelsius(amount, from.id), to.id)
    : (amount * from.factor) / to.factor;
}

const SIGNIFICANT_DIGITS = 6;
const TINY = 1e-6;
const HUGE = 1e15;

/**
A converted number the way a person would write it: grouped, with about six significant digits but never rounding away whole units (1,609,344, not 1,609,340), and in scientific notation only when it is very large or very small.
*/
export function formatAmount(value: number): string {
  const size = Math.abs(value);
  if (size !== 0 && (size < TINY || size >= HUGE)) {
    // Number() drops the zeros toExponential pads with: 1.20000e-7 is 1.2e-7.
    const [mantissa, exponent] = value
      .toExponential(SIGNIFICANT_DIGITS - 1)
      .split("e", 2);
    return `${Number(mantissa)}e${Number(exponent)}`;
  }
  const wholeDigits = Math.floor(Math.log10(size)) + 1;
  const format =
    size < 1
      ? new Intl.NumberFormat("en-US", {
          maximumSignificantDigits: SIGNIFICANT_DIGITS,
        })
      : new Intl.NumberFormat("en-US", {
          maximumFractionDigits: Math.max(0, SIGNIFICANT_DIGITS - wholeDigits),
        });
  return format.format(value);
}

export function unitName(unit: Unit, amount: number): string {
  return Math.abs(amount) === 1 ? unit.singular : unit.plural;
}
