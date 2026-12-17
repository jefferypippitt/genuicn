import "server-only";
import {
  createExtractTool,
  createSearchTool,
} from "@parallel-web/ai-sdk-tools";
import { generateText, isStepCount, Output } from "ai";
import {
  clampServings,
  recipeResultSchema,
} from "@/features/recipe/recipe-schema";
import { hostOf } from "@/lib/url-host";
import type {
  RecipeData,
  RecipeIngredient,
  RecipeNutrition,
  RecipeResult,
  RecipeStep,
} from "@/features/recipe/recipe-schema";

/**
Extracting a recipe from a page is reading, not reasoning, so it uses the same small model as news and chart research, separate from the chat model.
*/
const DEFAULT_RECIPE_MODEL = "anthropic/claude-haiku-5.5";

/**
Tool steps before the model must answer. Step 0 is forced to search and step 1 to extract, so the recipe comes from a real page rather than memory.
*/
const STEPS = 5;
const TIMEOUT_MS = 55_000;
const LIVE_FETCH_MAX_AGE_S = 86_400;
const MIN_INGREDIENTS = 2;
const MIN_STEPS = 2;

export class RecipeNotFoundError extends Error {
  constructor(dish: string, options?: ErrorOptions) {
    super(`No recipe found for "${dish}".`, options);
    this.name = "RecipeNotFoundError";
  }
}

function recipePrompt(dish: string): string {
  return `Find a real, well-tested recipe on the web for:

Dish: ${dish}

Requirements:
- Search first, then extract the best single recipe page from a reputable cooking publication or recipe site (such as Serious Eats, RecipeTin Eats, King Arthur Baking, Simply Recipes, BBC Good Food, Bon Appétit, NYT Cooking, Love & Lemons, Budget Bytes, Allrecipes, or similar).
- Copy the real ingredients, quantities, prep/cook times, and method from the extracted page. Never invent a recipe from memory.
- Keep ingredients clean and atomic: put the numeric quantity in amount (e.g. 400, 1.5, 0.25, or null for "to taste"), short unit in unit ("g", "ml", "cup", "tbsp", "tsp", or null), ingredient name in item, and optional short prep note in note ("finely grated", "diced").
- Write 4–10 clear, concise steps, each with a short 2–4 word title (e.g. "Boil water", "Sear chicken", "Simmer sauce") and set minutes when a step has a clear cooking or resting duration so the cook gets a timer.
- Include per-serving nutrition (calories, proteinGrams, carbsGrams, fatGrams, fiberGrams): copy it from the recipe page when listed, or calculate reasonable per-serving totals directly from the extracted ingredients if the page omits nutrition.
- Set sourceHref to the exact URL you extracted and sourceLabel to the site's clean name (e.g. "Serious Eats", "RecipeTin Eats").
- You have ${STEPS} tool steps, then you must answer from what you extracted.
- If no real recipe page can be extracted for this dish, fail rather than inventing one.`;
}

function cleanIngredients(
  ingredients: RecipeResult["ingredients"]
): RecipeIngredient[] {
  const cleaned: RecipeIngredient[] = [];
  for (const ingredient of ingredients) {
    const item = ingredient.item.trim();
    if (!item) {
      continue;
    }
    const amount =
      ingredient.amount !== null &&
      Number.isFinite(ingredient.amount) &&
      ingredient.amount > 0
        ? ingredient.amount
        : null;
    cleaned.push({
      amount,
      item,
      note: ingredient.note?.trim() || null,
      unit: ingredient.unit?.trim() || null,
    });
  }
  return cleaned;
}

function cleanSteps(steps: RecipeResult["steps"]): RecipeStep[] {
  const cleaned: RecipeStep[] = [];
  for (const step of steps) {
    const instruction = step.instruction.trim();
    if (!instruction) {
      continue;
    }
    const minutes =
      step.minutes !== null &&
      Number.isFinite(step.minutes) &&
      step.minutes >= 1
        ? Math.round(step.minutes)
        : null;
    cleaned.push({
      instruction,
      minutes,
      title: step.title?.trim() || null,
    });
  }
  return cleaned;
}

function cleanNutrition(
  nutrition: RecipeResult["nutrition"]
): RecipeNutrition | null {
  if (!nutrition) {
    return null;
  }
  const { calories, proteinGrams, carbsGrams, fatGrams, fiberGrams } =
    nutrition;
  if (
    !Number.isFinite(calories) ||
    !Number.isFinite(proteinGrams) ||
    !Number.isFinite(carbsGrams) ||
    !Number.isFinite(fatGrams)
  ) {
    return null;
  }
  return {
    calories: Math.max(0, Math.round(calories)),
    carbsGrams: Math.max(0, Math.round(carbsGrams)),
    fatGrams: Math.max(0, Math.round(fatGrams)),
    fiberGrams:
      fiberGrams !== null && Number.isFinite(fiberGrams)
        ? Math.max(0, Math.round(fiberGrams))
        : null,
    proteinGrams: Math.max(0, Math.round(proteinGrams)),
  };
}

function safeUrl(value: string | null | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  let parsed: URL;
  try {
    parsed = new URL(value.trim());
  } catch {
    return undefined;
  }
  return parsed.protocol === "https:" || parsed.protocol === "http:"
    ? parsed.href
    : undefined;
}

function toRecipeData(query: string, output: RecipeResult): RecipeData {
  const ingredients = cleanIngredients(output.ingredients);
  const steps = cleanSteps(output.steps);
  if (ingredients.length < MIN_INGREDIENTS || steps.length < MIN_STEPS) {
    throw new RecipeNotFoundError(query);
  }
  const sourceHref = safeUrl(output.sourceHref);
  const sourceLabel =
    output.sourceLabel?.trim() || (sourceHref ? hostOf(sourceHref) : undefined);

  return {
    asOf: Date.now(),
    cookMinutes:
      output.cookMinutes !== null && output.cookMinutes > 0
        ? Math.round(output.cookMinutes)
        : null,
    description: output.description?.trim() || null,
    dish: query,
    ingredients,
    nutrition: cleanNutrition(output.nutrition),
    prepMinutes:
      output.prepMinutes !== null && output.prepMinutes > 0
        ? Math.round(output.prepMinutes)
        : null,
    servings: clampServings(output.servings),
    sourceHref,
    sourceLabel,
    steps,
    title: output.title.trim() || query,
  };
}

async function researchOnce(
  query: string,
  abortSignal: AbortSignal
): Promise<RecipeData> {
  const model = process.env.RECIPE_MODEL || DEFAULT_RECIPE_MODEL;
  const webSearch = createSearchTool({
    client_model: model,
    max_results: 8,
    mode: "advanced",
  });
  const webExtract = createExtractTool({
    client_model: model,
    fetch_policy: { max_age_seconds: LIVE_FETCH_MAX_AGE_S },
  });

  const { output } = await generateText({
    abortSignal,
    instructions:
      "You extract real, accurate recipes from web pages for a generative UI recipe card. Never invent or recall a recipe from memory: every recipe must come from a page you extracted.",
    model,
    output: Output.object({ schema: recipeResultSchema }),
    prepareStep: ({ stepNumber }) => {
      if (stepNumber === 0) {
        return { toolChoice: { toolName: "webSearch", type: "tool" } };
      }
      if (stepNumber === 1) {
        return { toolChoice: { toolName: "webExtract", type: "tool" } };
      }
      return stepNumber >= STEPS ? { toolChoice: "none" } : {};
    },
    prompt: recipePrompt(query),
    stopWhen: isStepCount(STEPS + 1),
    tools: {
      webExtract,
      webSearch,
    },
  });

  if (!output?.ingredients?.length || !output?.steps?.length) {
    throw new RecipeNotFoundError(query);
  }
  return toRecipeData(query, output);
}

async function researchRecipe(query: string): Promise<RecipeData> {
  const abortSignal = AbortSignal.timeout(TIMEOUT_MS);
  try {
    return await researchOnce(query, abortSignal);
  } catch (error) {
    if (abortSignal.aborted) {
      throw error;
    }
    return await researchOnce(query, abortSignal);
  }
}

/**
Searches the web in real time with Parallel, extracts a real recipe page, and returns structured ingredients, timed steps, nutrition, and source citation.
*/
export async function getRecipe(dish: string): Promise<RecipeData> {
  const query = dish.trim();
  if (!query) {
    throw new RecipeNotFoundError(dish);
  }
  if (!process.env.PARALLEL_API_KEY) {
    throw new Error(
      "PARALLEL_API_KEY is missing. Add it to .env.local to load live recipes."
    );
  }

  try {
    return await researchRecipe(query);
  } catch (error) {
    if (error instanceof RecipeNotFoundError) {
      throw error;
    }
    if (Error.isError(error) && /PARALLEL_API_KEY/u.test(error.message)) {
      throw error;
    }
    throw new RecipeNotFoundError(query, { cause: error });
  }
}
