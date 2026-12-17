import { z } from "zod";

export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 24;
export const DEFAULT_SERVINGS = 4;

export interface RecipeIngredient {
  /**
  Numeric quantity for the recipe's base servings, or null for unmeasured items like "salt to taste".
  */
  readonly amount: number | null;
  readonly unit: string | null;
  readonly item: string;
  readonly note: string | null;
}

export interface RecipeStep {
  readonly title: string | null;
  readonly instruction: string;
  /**
  Optional duration in whole minutes; when set, the step shows a countdown timer.
  */
  readonly minutes: number | null;
}

export interface RecipeNutrition {
  readonly calories: number;
  readonly proteinGrams: number;
  readonly carbsGrams: number;
  readonly fatGrams: number;
  readonly fiberGrams: number | null;
}

export interface RecipeData {
  readonly asOf: number;
  readonly dish: string;
  readonly title: string;
  readonly description: string | null;
  readonly servings: number;
  readonly prepMinutes: number | null;
  readonly cookMinutes: number | null;
  readonly ingredients: readonly RecipeIngredient[];
  readonly steps: readonly RecipeStep[];
  readonly nutrition: RecipeNutrition | null;
  readonly sourceHref?: string;
  readonly sourceLabel?: string;
}

const MAX_MINUTES = 1440;
const MAX_CALORIES = 5000;
const MAX_MACRO_GRAMS = 500;

export const recipeResultSchema = z.object({
  cookMinutes: z
    .number()
    .int()
    .min(0)
    .max(MAX_MINUTES)
    .nullable()
    .describe("Cooking or baking time in minutes, or null if no-cook."),
  description: z
    .string()
    .nullable()
    .describe("One crisp sentence describing the dish, or null."),
  ingredients: z
    .array(
      z.object({
        amount: z
          .number()
          .positive()
          .nullable()
          .describe(
            "Numeric quantity for the recipe's base servings (e.g. 400, 1.5, 0.25), or null for 'to taste'."
          ),
        item: z
          .string()
          .describe(
            'Ingredient name without the quantity (e.g. "spaghetti", "large eggs").'
          ),
        note: z
          .string()
          .nullable()
          .describe(
            'Optional short prep note (e.g. "finely grated", "cut into small strips"), or null.'
          ),
        unit: z
          .string()
          .nullable()
          .describe(
            'Short unit such as "g", "ml", "cup", "tbsp", "tsp", "cloves", or null for counted items.'
          ),
      })
    )
    .min(2)
    .max(24),
  nutrition: z
    .object({
      calories: z.number().int().min(0).max(MAX_CALORIES),
      carbsGrams: z.number().min(0).max(MAX_MACRO_GRAMS),
      fatGrams: z.number().min(0).max(MAX_MACRO_GRAMS),
      fiberGrams: z.number().min(0).max(MAX_MACRO_GRAMS).nullable(),
      proteinGrams: z.number().min(0).max(MAX_MACRO_GRAMS),
    })
    .nullable()
    .describe(
      "Per-serving nutrition facts from the recipe page, or reasonable estimates from the extracted ingredients if the page omits nutrition."
    ),
  prepMinutes: z
    .number()
    .int()
    .min(0)
    .max(MAX_MINUTES)
    .nullable()
    .describe("Active prep time in minutes, or null."),
  servings: z
    .number()
    .int()
    .min(MIN_SERVINGS)
    .max(MAX_SERVINGS)
    .describe("Default serving count from the recipe (e.g. 4)."),
  sourceHref: z
    .string()
    .nullable()
    .describe("Exact URL of the recipe page that was extracted."),
  sourceLabel: z
    .string()
    .nullable()
    .describe(
      'Short publication name or domain (e.g. "Serious Eats", "RecipeTin Eats").'
    ),
  steps: z
    .array(
      z.object({
        instruction: z
          .string()
          .describe("Clear, concise single-step cooking instruction."),
        minutes: z
          .number()
          .int()
          .min(1)
          .max(MAX_MINUTES)
          .nullable()
          .describe(
            "Timer duration in whole minutes when this step involves waiting or cooking (e.g. 10), otherwise null."
          ),
        title: z
          .string()
          .nullable()
          .describe(
            'Short 2–4 word step label (e.g. "Boil water", "Render the pork", "Emulsify").'
          ),
      })
    )
    .min(2)
    .max(16),
  title: z.string().describe('Dish name, e.g. "Classic Spaghetti Carbonara".'),
});

export type RecipeResult = z.infer<typeof recipeResultSchema>;

const FRACTIONS: readonly [number, string][] = [
  [1 / 8, "⅛"],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [3 / 8, "⅜"],
  [1 / 2, "½"],
  [5 / 8, "⅝"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [7 / 8, "⅞"],
];

const FRACTION_TOLERANCE = 0.04;
const WHOLE_THRESHOLD = 10;
const ROUND_WHOLE_EPSILON = 0.02;
const MINUTES_PER_HOUR = 60;
const SECONDS_PER_MINUTE = 60;
const TENTHS = 10;
const KCAL_PER_GRAM_PROTEIN = 4;
const KCAL_PER_GRAM_CARBS = 4;
const KCAL_PER_GRAM_FAT = 9;
const PERCENT_SCALE = 100;

/**
FDA reference Daily Values for a 2,000 kcal diet (grams).
*/
export const DAILY_VALUE_GRAMS = {
  carbs: 275,
  fat: 78,
  fiber: 28,
  protein: 50,
} as const;

export type DailyValueNutrient = keyof typeof DAILY_VALUE_GRAMS;

export function dailyValuePercent(
  nutrient: DailyValueNutrient,
  grams: number
): number {
  return !Number.isFinite(grams) || grams <= 0
    ? 0
    : Math.round((grams / DAILY_VALUE_GRAMS[nutrient]) * PERCENT_SCALE);
}

export function clampServings(value: unknown): number {
  return typeof value !== "number" || !Number.isFinite(value)
    ? DEFAULT_SERVINGS
    : Math.min(Math.max(Math.round(value), MIN_SERVINGS), MAX_SERVINGS);
}

/**
Formats a scaled ingredient amount cleanly for cooking: culinary fractions for small amounts ("1 ½", "¼") and rounded decimals or whole numbers for larger counts ("400", "2.5").
*/
export function formatQuantity(value: number): string {
  if (!Number.isFinite(value) || value <= 0) {
    return "";
  }
  if (value >= WHOLE_THRESHOLD) {
    return String(Math.round(value));
  }
  const whole = Math.floor(value);
  const remainder = value - whole;
  if (remainder < ROUND_WHOLE_EPSILON) {
    return String(whole);
  }
  if (1 - remainder < ROUND_WHOLE_EPSILON) {
    return String(whole + 1);
  }
  for (const [fraction, glyph] of FRACTIONS) {
    if (Math.abs(remainder - fraction) <= FRACTION_TOLERANCE) {
      return whole > 0 ? `${whole} ${glyph}` : glyph;
    }
  }
  const rounded = Math.round(value * TENTHS) / TENTHS;
  return Number.isSafeInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatMeasure(
  ingredient: Pick<RecipeIngredient, "amount" | "unit">,
  scale: number
): string {
  if (ingredient.amount === null || ingredient.amount <= 0) {
    return ingredient.unit?.trim() ?? "";
  }
  const quantity = formatQuantity(ingredient.amount * scale);
  const unit = ingredient.unit?.trim() ?? "";
  return unit ? `${quantity} ${unit}` : quantity;
}

export function formatIngredientLine(
  ingredient: RecipeIngredient,
  scale: number
): string {
  const measure = formatMeasure(ingredient, scale);
  const head = measure ? `${measure} ${ingredient.item}` : ingredient.item;
  const note = ingredient.note?.trim();
  return note ? `${head}, ${note}` : head;
}

export function formatMinutes(minutes: number | null): string | null {
  if (minutes === null || !Number.isFinite(minutes) || minutes <= 0) {
    return null;
  }
  const whole = Math.round(minutes);
  const hours = Math.floor(whole / MINUTES_PER_HOUR);
  if (hours === 0) {
    return `${whole} min`;
  }
  const rest = whole % MINUTES_PER_HOUR;
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`;
}

export function totalMinutes(
  prepMinutes: number | null,
  cookMinutes: number | null
): number | null {
  const prep = prepMinutes && prepMinutes > 0 ? Math.round(prepMinutes) : 0;
  const cook = cookMinutes && cookMinutes > 0 ? Math.round(cookMinutes) : 0;
  const sum = prep + cook;
  return sum > 0 ? sum : null;
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / SECONDS_PER_MINUTE);
  const secs = safe % SECONDS_PER_MINUTE;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function macroShares(nutrition: RecipeNutrition): {
  readonly protein: number;
  readonly carbs: number;
  readonly fat: number;
} {
  const proteinKcal =
    Math.max(0, nutrition.proteinGrams) * KCAL_PER_GRAM_PROTEIN;
  const carbsKcal = Math.max(0, nutrition.carbsGrams) * KCAL_PER_GRAM_CARBS;
  const fatKcal = Math.max(0, nutrition.fatGrams) * KCAL_PER_GRAM_FAT;
  const total = proteinKcal + carbsKcal + fatKcal;
  if (total <= 0) {
    return { carbs: 0, fat: 0, protein: 0 };
  }
  const protein = Math.round((proteinKcal / total) * PERCENT_SCALE);
  const carbs = Math.round((carbsKcal / total) * PERCENT_SCALE);
  const fat = Math.max(0, PERCENT_SCALE - protein - carbs);
  return { carbs, fat, protein };
}

export function summarizeRecipe(
  recipe: Pick<
    RecipeData,
    | "title"
    | "servings"
    | "prepMinutes"
    | "cookMinutes"
    | "ingredients"
    | "steps"
  >
): string {
  const total = formatMinutes(
    totalMinutes(recipe.prepMinutes, recipe.cookMinutes)
  );
  const parts = [
    recipe.title,
    `serves ${recipe.servings}`,
    total ? `${total} total` : null,
    `${recipe.ingredients.length} ingredients`,
    `${recipe.steps.length} steps`,
  ].filter(Boolean);
  return parts.join(", ");
}

function nutritionSummaryLine(nutrition: RecipeNutrition): string {
  const parts = [
    `${Math.round(nutrition.calories)} kcal`,
    `${Math.round(nutrition.proteinGrams)}g protein`,
    `${Math.round(nutrition.carbsGrams)}g carbs`,
    `${Math.round(nutrition.fatGrams)}g fat`,
  ];
  if (nutrition.fiberGrams !== null) {
    parts.push(`${Math.round(nutrition.fiberGrams)}g fiber`);
  }
  return parts.join(" · ");
}

/**
Plain-text version of the recipe scaled to the active serving count, for the Copy button.
*/
export function recipeToText(recipe: RecipeData, servings: number): string {
  const base = clampServings(recipe.servings);
  const current = clampServings(servings);
  const scale = current / base;
  const prep = formatMinutes(recipe.prepMinutes);
  const cook = formatMinutes(recipe.cookMinutes);
  const meta = [
    `Servings: ${current}`,
    prep ? `Prep: ${prep}` : null,
    cook ? `Cook: ${cook}` : null,
  ].filter(Boolean);

  const lines: string[] = [recipe.title, meta.join(" · ")];
  if (recipe.nutrition) {
    lines.push(
      `Nutrition (per serving): ${nutritionSummaryLine(recipe.nutrition)}`
    );
  }
  lines.push(
    "",
    "Ingredients:",
    ...recipe.ingredients.map(
      (ingredient) => `- ${formatIngredientLine(ingredient, scale)}`
    ),
    "",
    "Steps:",
    ...recipe.steps.map((step, index) => {
      const heading = step.title?.trim() ? `${step.title.trim()}: ` : "";
      return `${index + 1}. ${heading}${step.instruction}`;
    })
  );
  if (recipe.sourceHref) {
    lines.push("", `Source: ${recipe.sourceHref}`);
  }
  return lines.join("\n");
}
