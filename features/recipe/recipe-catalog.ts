import { z } from "zod";
import { MAX_SERVINGS, MIN_SERVINGS } from "@/features/recipe/recipe-schema";

export const recipeCatalogEntry = {
  description:
    'A live recipe card with checkable scaled ingredients, step-by-step cooking mode with timers, and per-serving nutrition facts. Use whenever the user asks for a recipe, how to cook or bake a dish, or ingredients and steps for a meal ("spaghetti carbonara", "fluffy buttermilk pancakes", "chicken tikka masala for 6", "quick weeknight stir fry"). Emit RecipeCard directly without calling webSearch — the card searches the web in real time and cites its source itself. Never write out a recipe in prose or invent ingredients. Not for kitchen unit conversions alone ("2 cups to ml"): that\'s ConverterCard.',
  props: z.object({
    dish: z
      .string()
      .describe(
        'Dish or recipe to look up, taken from the user\'s question — e.g. "classic spaghetti carbonara", "fluffy buttermilk pancakes", "high-protein banana pancakes".'
      ),
    servings: z
      .number()
      .int()
      .min(MIN_SERVINGS)
      .max(MAX_SERVINGS)
      .nullable()
      .describe(
        'Only set when the user explicitly names a serving count (e.g. 2 for "for two", 6 for "for 6"). Otherwise MUST be null so the recipe keeps its original yield.'
      ),
  }),
};
