import { listOf } from "@/features/chat/lookup";
import { loadRecipe } from "@/features/recipe/recipe-requests";
import { hostOf } from "@/lib/url-host";
import type { CardLookup, Source } from "@/features/chat/lookup";

function dishOf(properties: Record<string, unknown>): string {
  return typeof properties.dish === "string" ? properties.dish.trim() : "";
}

function recipeSources(result: unknown): readonly Source[] {
  if (!result || typeof result !== "object") {
    return [];
  }
  const { sourceHref, sourceLabel } = result as {
    sourceHref?: unknown;
    sourceLabel?: unknown;
  };
  if (typeof sourceHref !== "string" || !sourceHref) {
    return [];
  }
  const label =
    typeof sourceLabel === "string" && sourceLabel.trim()
      ? sourceLabel.trim()
      : hostOf(sourceHref);
  return [{ href: sourceHref, label }];
}

export const recipeLookup: CardLookup = {
  intent: (dishes) =>
    dishes.length === 1
      ? `A recipe for ${dishes[0]}`
      : `Recipes for ${listOf(dishes)}`,
  load: (properties) => {
    const dish = dishOf(properties);
    return dish
      ? loadRecipe(dish)
      : Promise.reject(
          new Error('Pass a dish, for example "classic spaghetti carbonara".')
        );
  },
  resultSources: recipeSources,
  sources: () => [{ href: "https://parallel.ai/", label: "parallel.ai" }],
  subject: (properties) => dishOf(properties) || null,
};
