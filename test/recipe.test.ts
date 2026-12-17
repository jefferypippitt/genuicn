import { describe, expect, it } from "vitest";
import {
  clampServings,
  dailyValuePercent,
  formatIngredientLine,
  formatMeasure,
  formatMinutes,
  formatQuantity,
  formatTimer,
  macroShares,
  recipeToText,
  summarizeRecipe,
  totalMinutes,
} from "@/features/recipe/recipe-schema";
import type { RecipeData } from "@/features/recipe/recipe-schema";

const CARBONARA: RecipeData = {
  asOf: 1_765_800_000_000,
  cookMinutes: 15,
  description: "Silky Roman pasta.",
  dish: "spaghetti carbonara",
  ingredients: [
    { amount: 400, item: "spaghetti", note: null, unit: "g" },
    { amount: 1.5, item: "black pepper", note: "freshly cracked", unit: "tsp" },
    { amount: 4, item: "egg yolks", note: null, unit: null },
    { amount: null, item: "kosher salt", note: "to taste", unit: null },
  ],
  nutrition: {
    calories: 620,
    carbsGrams: 66,
    fatGrams: 24,
    fiberGrams: 3,
    proteinGrams: 29,
  },
  prepMinutes: 10,
  servings: 4,
  sourceHref: "https://www.seriouseats.com/pasta-alla-carbonara-recipe",
  sourceLabel: "Serious Eats",
  steps: [
    { instruction: "Boil the pasta.", minutes: 9, title: "Boil" },
    {
      instruction: "Toss with egg and cheese.",
      minutes: null,
      title: "Finish",
    },
  ],
  title: "Spaghetti Carbonara",
};

describe(clampServings, () => {
  it("clamps serving counts into 1..24 and defaults invalid inputs to 4", () => {
    expect(clampServings(0)).toBe(1);
    expect(clampServings(null)).toBe(4);
    expect(clampServings(1)).toBe(1);
    expect(clampServings(30)).toBe(24);
    expect(clampServings(2.6)).toBe(3);
  });
});

describe(formatQuantity, () => {
  it("formats small amounts with cooking fractions", () => {
    expect(formatQuantity(0.5)).toBe("½");
    expect(formatQuantity(1.5)).toBe("1 ½");
    expect(formatQuantity(0.25)).toBe("¼");
    expect(formatQuantity(1 / 3)).toBe("⅓");
    expect(formatQuantity(0.75)).toBe("¾");
  });

  it("rounds large metric amounts to whole numbers", () => {
    expect(formatQuantity(600)).toBe("600");
    expect(formatQuantity(112.5)).toBe("113");
  });

  it("returns empty string for non-positive or non-finite amounts", () => {
    expect(formatQuantity(0)).toBe("");
    expect(formatQuantity(-1)).toBe("");
    expect(formatQuantity(NaN)).toBe("");
  });
});

describe(formatMeasure, () => {
  it("formats scaled amounts with units cleanly", () => {
    expect(formatMeasure({ amount: 400, unit: "g" }, 1)).toBe("400 g");
    expect(formatMeasure({ amount: 1.5, unit: "cups" }, 1)).toBe("1 ½ cups");
    expect(formatMeasure({ amount: 4, unit: null }, 0.5)).toBe("2");
  });
});

describe(formatIngredientLine, () => {
  it("formats measured and unmeasured lines with optional notes", () => {
    expect(formatIngredientLine(CARBONARA.ingredients[0], 0.5)).toBe(
      "200 g spaghetti"
    );
    expect(formatIngredientLine(CARBONARA.ingredients[1], 1)).toBe(
      "1 ½ tsp black pepper, freshly cracked"
    );
    expect(formatIngredientLine(CARBONARA.ingredients[3], 2)).toBe(
      "kosher salt, to taste"
    );
  });
});

describe(formatMinutes, () => {
  it("formats minutes and hours cleanly", () => {
    expect(formatMinutes(25)).toBe("25 min");
    expect(formatMinutes(60)).toBe("1 hr");
    expect(formatMinutes(75)).toBe("1 hr 15 min");
    expect(formatMinutes(null)).toBeNull();
  });
});

describe(totalMinutes, () => {
  it("adds positive prep and cook minutes", () => {
    expect(totalMinutes(10, 15)).toBe(25);
    expect(totalMinutes(10, null)).toBe(10);
    expect(totalMinutes(null, null)).toBeNull();
  });
});

describe(formatTimer, () => {
  it("formats countdown seconds as M:SS", () => {
    expect(formatTimer(0)).toBe("0:00");
    expect(formatTimer(65)).toBe("1:05");
    expect(formatTimer(600)).toBe("10:00");
  });
});

describe(dailyValuePercent, () => {
  it("computes rounded % Daily Value against a 2,000 kcal reference", () => {
    expect(dailyValuePercent("protein", 25)).toBe(50);
    expect(dailyValuePercent("carbs", 55)).toBe(20);
    expect(dailyValuePercent("fat", 39)).toBe(50);
    expect(dailyValuePercent("fiber", 0)).toBe(0);
  });
});

describe(macroShares, () => {
  it("computes calorie shares that sum to 100", () => {
    const shares = macroShares({
      calories: 620,
      carbsGrams: 66,
      fatGrams: 24,
      fiberGrams: 3,
      proteinGrams: 29,
    });

    expect(shares.protein + shares.carbs + shares.fat).toBe(100);
    expect(shares.carbs).toBeGreaterThan(shares.protein);
  });
});

describe(summarizeRecipe, () => {
  it("writes a readable summary string", () => {
    expect(summarizeRecipe(CARBONARA)).toBe(
      "Spaghetti Carbonara, serves 4, 25 min total, 4 ingredients, 2 steps"
    );
  });
});

describe(recipeToText, () => {
  it("scales ingredient quantities and includes steps and source URL", () => {
    const text = recipeToText(CARBONARA, 2);

    expect(text).toContain("Servings: 2");
    expect(text).toContain("- 200 g spaghetti");
    expect(text).toContain("1. Boil: Boil the pasta.");
    expect(text).toContain("620 kcal");
    expect(text).toContain(
      "Source: https://www.seriouseats.com/pasta-alla-carbonara-recipe"
    );
  });
});
