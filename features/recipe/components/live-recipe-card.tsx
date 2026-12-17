"use client";

import { useEffect, useState } from "react";
import { RecipeCard } from "@/features/recipe/components/recipe-card";
import { loadRecipe } from "@/features/recipe/recipe-requests";
import type { RecipeData } from "@/features/recipe/recipe-schema";

type Result =
  | { key: string; status: "ready"; data: RecipeData }
  | { key: string; status: "error"; message: string };

export function LiveRecipeCard({
  dish,
  servings,
  streaming = false,
  className,
}: {
  readonly dish?: string;
  readonly servings?: number | null;
  /**
  The model is still writing the card's props.
  */
  readonly streaming?: boolean;
  readonly className?: string;
}) {
  const [result, setResult] = useState<Result | null>(null);
  const key = dish?.trim().toLowerCase() ?? "";

  useEffect(() => {
    let isCancelled = false;
    const run = async (query: string) => {
      let next: Result;
      try {
        next = { data: await loadRecipe(query), key, status: "ready" };
      } catch (error) {
        next = {
          key,
          message: Error.isError(error) ? error.message : "Recipe failed.",
          status: "error",
        };
      }
      if (!isCancelled) {
        setResult(next);
      }
    };
    if (!streaming && dish?.trim()) {
      run(dish.trim());
    }
    return () => {
      isCancelled = true;
    };
  }, [dish, key, streaming]);

  if (streaming || !dish?.trim()) {
    return <RecipeCard state="streaming" dish={dish} className={className} />;
  }

  const current = result?.key === key ? result : null;
  if (current?.status === "ready") {
    return (
      <RecipeCard
        state="ready"
        data={current.data}
        initialServings={servings ?? undefined}
        className={className}
      />
    );
  }
  if (current?.status === "error") {
    return (
      <RecipeCard
        state="error"
        dish={dish}
        error={current.message}
        className={className}
      />
    );
  }
  return <RecipeCard state="loading" dish={dish} className={className} />;
}
