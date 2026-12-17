import type { RecipeData } from "@/features/recipe/recipe-schema";

/**
One request per dish, shared by every card that asks within ten minutes, matching the API route cache. The thinking steps start it and the card reuses it.
*/
const sharedRecipeRequests = new Map<
  string,
  { expiresAt: number; recipe: Promise<RecipeData> }
>();
const REUSE_MS = 600_000;

function cacheKey(dish: string) {
  return dish.trim().toLowerCase();
}

async function fetchRecipe(dish: string) {
  const response = await fetch(
    `/api/recipe?${new URLSearchParams({ dish: dish.trim() })}`
  );
  const body = (await response.json()) as RecipeData | { error: string };
  if (!response.ok || "error" in body) {
    throw new Error(
      "error" in body ? body.error : `Recipe request failed: ${response.status}`
    );
  }
  return body;
}

async function requestRecipe(key: string, dish: string) {
  try {
    return await fetchRecipe(dish);
  } catch (error) {
    sharedRecipeRequests.delete(key);
    throw error;
  }
}

export function loadRecipe(dish: string) {
  const key = cacheKey(dish);
  const hit = sharedRecipeRequests.get(key);
  if (hit && Date.now() < hit.expiresAt) {
    return hit.recipe;
  }
  const recipe = requestRecipe(key, dish);
  sharedRecipeRequests.set(key, {
    expiresAt: Date.now() + REUSE_MS,
    recipe,
  });
  return recipe;
}

/**
Seeds the client cache from a docs recording so replayed chats show the recorded recipe without a live search.
*/
export function primeRecipe(dish: string, data: RecipeData) {
  sharedRecipeRequests.set(cacheKey(dish), {
    expiresAt: Infinity,
    recipe: Promise.resolve(data),
  });
}
