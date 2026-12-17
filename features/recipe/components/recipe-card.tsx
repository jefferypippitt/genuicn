"use client";

import {
  ArrowUpRight,
  Check,
  Copy,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckboxGroup, CheckboxItem } from "@/components/ui/checkbox-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TabItem, TabPanel, Tabs, TabsList } from "@/components/ui/tabs";
import { TabsSubtle, TabsSubtleItem } from "@/components/ui/tabs-subtle";
import { CARD_FRAME as SHARED_CARD_FRAME } from "@/lib/card-frame";
import { fontWeights } from "@/lib/font-weight";
import { hostOf } from "@/lib/url-host";
import { cn } from "@/lib/utils";
import {
  MAX_SERVINGS,
  MIN_SERVINGS,
  clampServings,
  dailyValuePercent,
  formatIngredientLine,
  formatMinutes,
  formatTimer,
  recipeToText,
  summarizeRecipe,
} from "@/features/recipe/recipe-schema";
import type {
  RecipeData,
  RecipeIngredient,
  RecipeNutrition,
  RecipeStep,
} from "@/features/recipe/recipe-schema";

export type RecipeCardState = "streaming" | "loading" | "ready" | "error";

const RECIPE_TABS = ["ingredients", "steps", "nutrition"] as const;
type RecipeTab = (typeof RECIPE_TABS)[number];
type StepsView = "cook" | "list";

const CARD_FRAME = `${SHARED_CARD_FRAME} flex w-full max-w-lg flex-col gap-3`;
const SKELETON_ROWS = 5;
const COPIED_MS = 1600;
const TIMER_TICK_MS = 1000;
const SECONDS_PER_MINUTE = 60;

function faviconUrl(host: string): string {
  const query = new URLSearchParams({ domain: host, sz: "64" });
  return `https://www.google.com/s2/favicons?${query}`;
}

function ingredientKey(ingredient: RecipeIngredient, position: number): string {
  return `${position}:${ingredient.item}:${ingredient.unit ?? ""}`;
}

function stepKey(step: RecipeStep, position: number): string {
  return `${position}:${step.title ?? step.instruction.slice(0, 24)}`;
}

const StepTimer = ({ minutes }: { readonly minutes: number }) => {
  const totalSeconds = Math.max(1, Math.round(minutes)) * SECONDS_PER_MINUTE;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (isRunning) {
      const timer = setInterval(() => {
        setRemaining((current) => Math.max(0, current - 1));
      }, TIMER_TICK_MS);
      return () => clearInterval(timer);
    }
    return () => {
      // Idle timer has no interval to clear.
    };
  }, [isRunning]);

  const isDone = remaining === 0;
  const active = isRunning && !isDone;

  const toggle = () => {
    if (isDone) {
      setRemaining(totalSeconds);
      setIsRunning(true);
      return;
    }
    setIsRunning((was) => !was);
  };

  const reset = () => {
    setIsRunning(false);
    setRemaining(totalSeconds);
  };

  let buttonLabel = "Start";
  if (active) {
    buttonLabel = "Pause";
  } else if (isDone) {
    buttonLabel = "Restart";
  }

  return (
    <div className="bg-background mt-3 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5">
      <div className="flex items-center gap-1.5 text-xs">
        <Timer aria-hidden className="text-muted-foreground size-3.5" />
        <span
          className="font-mono tabular-nums"
          style={{ fontVariationSettings: fontWeights.semibold }}
        >
          {formatTimer(remaining)}
        </span>
        {isDone ? <span className="text-muted-foreground">Done</span> : null}
      </div>
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="secondary"
          size="compact"
          leadingIcon={active ? Pause : Play}
          onClick={toggle}
        >
          {buttonLabel}
        </Button>
        {remaining < totalSeconds ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-compact"
            aria-label="Reset timer"
            onClick={reset}
          >
            <RotateCcw aria-hidden className="size-3.5" />
          </Button>
        ) : null}
      </div>
    </div>
  );
};

const IngredientsPanel = ({
  ingredients,
  servings,
  scale,
  checkedIndices,
  onServingsChange,
  onToggle,
  onClear,
}: {
  readonly ingredients: readonly RecipeIngredient[];
  readonly servings: number;
  readonly scale: number;
  readonly checkedIndices: Set<number>;
  readonly onServingsChange: (next: number) => void;
  readonly onToggle: (index: number) => void;
  readonly onClear: () => void;
}) => (
  <div className="flex flex-col gap-2">
    <div className="flex items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-1.5">
        <span className="text-muted-foreground">Servings</span>
        <div className="bg-muted/60 inline-flex items-center gap-0.5 rounded-lg border p-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-compact"
            aria-label="Decrease servings"
            disabled={servings <= MIN_SERVINGS}
            onClick={() => onServingsChange(servings - 1)}
            className="size-6"
          >
            <Minus aria-hidden className="size-3" />
          </Button>
          <span
            className="min-w-6 text-center tabular-nums"
            style={{ fontVariationSettings: fontWeights.semibold }}
          >
            {servings}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-compact"
            aria-label="Increase servings"
            disabled={servings >= MAX_SERVINGS}
            onClick={() => onServingsChange(servings + 1)}
            className="size-6"
          >
            <Plus aria-hidden className="size-3" />
          </Button>
        </div>
      </div>
      <div className="text-muted-foreground flex items-center gap-1.5 tabular-nums">
        <span>
          {checkedIndices.size}/{ingredients.length} ready
        </span>
        {checkedIndices.size > 0 ? (
          <Button
            type="button"
            variant="ghost"
            size="compact"
            onClick={onClear}
          >
            Clear
          </Button>
        ) : null}
      </div>
    </div>

    <CheckboxGroup checkedIndices={checkedIndices} size="compact">
      {ingredients.map((ingredient, index) => (
        <CheckboxItem
          key={ingredientKey(ingredient, index)}
          index={index}
          label={formatIngredientLine(ingredient, scale)}
          checked={checkedIndices.has(index)}
          onToggle={() => onToggle(index)}
          className="h-auto min-h-7 py-1.5"
        />
      ))}
    </CheckboxGroup>
  </div>
);

const CookStepView = ({
  steps,
  activeStep,
  completedSteps,
  onSelectStep,
  onAdvance,
}: {
  readonly steps: readonly RecipeStep[];
  readonly activeStep: number;
  readonly completedSteps: ReadonlySet<number>;
  readonly onSelectStep: (index: number) => void;
  readonly onAdvance: () => void;
}) => {
  const step = steps[activeStep];
  if (!step) {
    return null;
  }
  const isLast = activeStep >= steps.length - 1;
  const isFinished = isLast && completedSteps.has(activeStep);
  let advanceLabel = "Done & next";
  if (isLast) {
    advanceLabel = isFinished ? "Cooked" : "Finish";
  }

  return (
    <div className="flex flex-col gap-2.5">
      <TabsSubtle
        size="compact"
        selectedIndex={activeStep}
        onSelect={onSelectStep}
        aria-label="Recipe steps"
      >
        {steps.map((item, index) => {
          const isCompleted = completedSteps.has(index) && index !== activeStep;
          return (
            <TabsSubtleItem
              key={stepKey(item, index)}
              index={index}
              label={isCompleted ? `✓ ${index + 1}` : String(index + 1)}
            />
          );
        })}
      </TabsSubtle>

      <div className="bg-muted/35 rounded-xl border px-3.5 py-3">
        <p className="text-sm leading-relaxed">
          <span style={{ fontVariationSettings: fontWeights.semibold }}>
            {activeStep + 1}. {step.title ? `${step.title}: ` : ""}
          </span>
          <span>{step.instruction}</span>
        </p>
        {step.minutes ? (
          <StepTimer
            key={`${activeStep}:${step.minutes}`}
            minutes={step.minutes}
          />
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="tertiary"
          size="compact"
          disabled={activeStep === 0}
          onClick={() => onSelectStep(Math.max(0, activeStep - 1))}
        >
          Back
        </Button>
        <Button
          type="button"
          variant="primary"
          size="compact"
          onClick={onAdvance}
        >
          {advanceLabel}
        </Button>
      </div>
    </div>
  );
};

const StepsPanel = ({
  steps,
  activeStep,
  completedSteps,
  view,
  onViewChange,
  onSelectStep,
  onAdvance,
}: {
  readonly steps: readonly RecipeStep[];
  readonly activeStep: number;
  readonly completedSteps: ReadonlySet<number>;
  readonly view: StepsView;
  readonly onViewChange: (next: StepsView) => void;
  readonly onSelectStep: (index: number) => void;
  readonly onAdvance: () => void;
}) => (
  <div className="flex flex-col gap-2.5">
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="text-muted-foreground tabular-nums">
        {view === "cook"
          ? `Step ${activeStep + 1} of ${steps.length}`
          : `${steps.length} steps`}
      </span>
      <Tabs
        size="compact"
        value={view}
        onValueChange={(next) =>
          onViewChange(next === "list" ? "list" : "cook")
        }
      >
        <TabsList aria-label="Steps view">
          <TabItem value="cook" label="Cook" />
          <TabItem value="list" label="All" />
        </TabsList>
      </Tabs>
    </div>

    {view === "cook" ? (
      <CookStepView
        steps={steps}
        activeStep={activeStep}
        completedSteps={completedSteps}
        onSelectStep={onSelectStep}
        onAdvance={onAdvance}
      />
    ) : (
      <ol className="flex flex-col gap-2 text-sm leading-snug">
        {steps.map((step, index) => (
          <li key={stepKey(step, index)} className="flex gap-2">
            <span className="text-muted-foreground w-4 shrink-0 pt-0.5 text-right text-xs tabular-nums">
              {index + 1}.
            </span>
            <p className="min-w-0 flex-1">
              {step.title ? (
                <span style={{ fontVariationSettings: fontWeights.semibold }}>
                  {step.title}:{" "}
                </span>
              ) : null}
              <span>{step.instruction}</span>
              {step.minutes ? (
                <span className="text-muted-foreground ml-1.5 text-xs tabular-nums">
                  ({step.minutes} min)
                </span>
              ) : null}
            </p>
          </li>
        ))}
      </ol>
    )}
  </div>
);

const NutritionPanel = ({
  nutrition,
}: {
  readonly nutrition: RecipeNutrition;
}) => {
  const rows = [
    {
      amount: `${Math.round(nutrition.proteinGrams)} g`,
      daily: `${dailyValuePercent("protein", nutrition.proteinGrams)}%`,
      nutrient: "Protein",
    },
    {
      amount: `${Math.round(nutrition.carbsGrams)} g`,
      daily: `${dailyValuePercent("carbs", nutrition.carbsGrams)}%`,
      nutrient: "Carbohydrates",
    },
    {
      amount: `${Math.round(nutrition.fatGrams)} g`,
      daily: `${dailyValuePercent("fat", nutrition.fatGrams)}%`,
      nutrient: "Total fat",
    },
    ...(nutrition.fiberGrams === null
      ? []
      : [
          {
            amount: `${Math.round(nutrition.fiberGrams)} g`,
            daily: `${dailyValuePercent("fiber", nutrition.fiberGrams)}%`,
            nutrient: "Dietary fiber",
          },
        ]),
  ];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2 px-1">
        <p className="text-2xl tracking-tight tabular-nums">
          <span style={{ fontVariationSettings: fontWeights.semibold }}>
            {Math.round(nutrition.calories)}
          </span>{" "}
          <span className="text-muted-foreground text-xs">kcal</span>
        </p>
        <span className="text-muted-foreground text-xs">Per serving</span>
      </div>

      <Table size="compact">
        <TableHeader>
          <TableRow>
            <TableHead>Nutrient</TableHead>
            <TableHead className="text-right">Amount</TableHead>
            <TableHead className="text-right">% Daily</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={row.nutrient} index={index}>
              <TableCell>{row.nutrient}</TableCell>
              <TableCell className="text-right tabular-nums">
                {row.amount}
              </TableCell>
              <TableCell className="text-right tabular-nums">
                {row.daily}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <p className="text-muted-foreground px-1 text-xs">
        % Daily Value based on a 2,000 kcal diet.
      </p>
    </div>
  );
};

const SourceFooter = ({
  href,
  label,
}: {
  readonly href: string;
  readonly label?: string;
}) => {
  const host = hostOf(href);
  return (
    <footer className="border-t pt-2.5">
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="group focus-visible:ring-ring text-muted-foreground hover:text-foreground inline-flex max-w-full items-center gap-1.5 rounded text-xs transition-colors outline-none focus-visible:ring-2"
      >
        {/* eslint-disable-next-line @next/next/no-img-element, react-doctor/nextjs-no-img-element -- 14px favicon from any recipe host */}
        <img
          src={faviconUrl(host)}
          alt=""
          width={14}
          height={14}
          loading="lazy"
          className="size-3.5 shrink-0 rounded-sm"
        />
        <span className="truncate">{label || host}</span>
        <ArrowUpRight
          aria-hidden
          className="size-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
        />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    </footer>
  );
};

export const RecipeCardSkeleton = ({
  dish,
  streaming = false,
  className,
}: {
  readonly dish?: string;
  readonly streaming?: boolean;
  readonly className?: string;
}) => (
  <output className={cn(CARD_FRAME, className)}>
    <span className="sr-only">
      {dish ? `Loading recipe for ${dish}` : "Loading recipe"}
    </span>
    <div className="flex flex-col gap-1.5">
      {dish ? (
        <p className="truncate text-sm">
          <span className="text-muted-foreground">Recipe · </span>
          <span style={{ fontVariationSettings: fontWeights.semibold }}>
            {dish}
          </span>
          {streaming ? <span className="text-muted-foreground">…</span> : null}
        </p>
      ) : (
        <div className="bg-muted h-4 w-44 animate-pulse rounded" />
      )}
      <div className="bg-muted h-3 w-52 animate-pulse rounded" />
    </div>
    <div className="bg-muted h-7 w-full animate-pulse rounded-lg" />
    <ul aria-hidden className="flex flex-col gap-2 py-1">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <li key={`row-${index + 1}`} className="flex items-center gap-2.5">
          <div className="bg-muted size-4 shrink-0 animate-pulse rounded" />
          <div className="bg-muted h-3.5 flex-1 animate-pulse rounded" />
        </li>
      ))}
    </ul>
  </output>
);

const RecipeError = ({
  dish,
  message,
  className,
}: {
  readonly dish?: string;
  readonly message: string;
  readonly className?: string;
}) => (
  <div role="alert" className={cn(CARD_FRAME, className)}>
    <p
      className="text-sm"
      style={{ fontVariationSettings: fontWeights.semibold }}
    >
      {dish ? `No recipe for ${dish}` : "Couldn't load the recipe"}
    </p>
    <p className="text-muted-foreground text-xs">{message}</p>
  </div>
);

const ReadyRecipeCard = ({
  data,
  initialServings,
  className,
}: {
  readonly data: RecipeData;
  readonly initialServings?: number;
  readonly className?: string;
}) => {
  const baseServings = clampServings(data.servings);
  const [servings, setServings] = useState(() =>
    clampServings(initialServings ?? baseServings)
  );
  const [tab, setTab] = useState<RecipeTab>("ingredients");
  const [stepsView, setStepsView] = useState<StepsView>("cook");
  const [checkedIndices, setCheckedIndices] = useState<Set<number>>(
    () => new Set()
  );
  const [activeStep, setActiveStep] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<ReadonlySet<number>>(
    () => new Set()
  );
  const [isCopied, setIsCopied] = useState(false);

  const scale = servings / baseServings;
  const prep = formatMinutes(data.prepMinutes);
  const cook = formatMinutes(data.cookMinutes);
  const metaParts = [
    `Servings: ${servings}`,
    prep ? `Prep: ${prep}` : null,
    cook ? `Cook: ${cook}` : null,
    data.nutrition ? `${Math.round(data.nutrition.calories)} kcal` : null,
  ].filter(Boolean);

  const toggleIngredient = (index: number) => {
    setCheckedIndices((previous) => {
      const next = new Set(previous);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  };

  const advanceStep = () => {
    setCompletedSteps((previous) => {
      const next = new Set(previous);
      next.add(activeStep);
      return next;
    });
    if (activeStep < data.steps.length - 1) {
      setActiveStep((current) => current + 1);
    }
  };

  const copyRecipe = async () => {
    try {
      await navigator.clipboard.writeText(recipeToText(data, servings));
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), COPIED_MS);
    } catch {
      // Clipboard unavailable in restricted contexts.
    }
  };

  const activeTab: RecipeTab =
    tab === "nutrition" && !data.nutrition ? "ingredients" : tab;

  const selectTab = (value: string) => {
    const matched = RECIPE_TABS.find((candidate) => candidate === value);
    if (matched) {
      setTab(matched);
    }
  };

  return (
    <section
      aria-label={summarizeRecipe(data)}
      className={cn(CARD_FRAME, className)}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3
            className="truncate text-base leading-snug tracking-tight"
            style={{ fontVariationSettings: fontWeights.semibold }}
          >
            {data.title}
          </h3>
          <p className="text-muted-foreground mt-0.5 text-xs tabular-nums">
            {metaParts.join(" · ")}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="compact"
          leadingIcon={isCopied ? Check : Copy}
          onClick={copyRecipe}
          aria-label={isCopied ? "Recipe copied" : "Copy recipe"}
        >
          {isCopied ? "Copied" : "Copy"}
        </Button>
      </header>

      <Tabs
        size="compact"
        value={activeTab}
        onValueChange={selectTab}
        className="flex flex-col gap-3"
      >
        <TabsList aria-label="Recipe sections" className="w-full">
          <TabItem
            value="ingredients"
            label={`Ingredients (${data.ingredients.length})`}
            className="flex-1 justify-center"
          />
          <TabItem
            value="steps"
            label={`Steps (${data.steps.length})`}
            className="flex-1 justify-center"
          />
          {data.nutrition ? (
            <TabItem
              value="nutrition"
              label="Nutrition"
              className="flex-1 justify-center"
            />
          ) : null}
        </TabsList>

        <TabPanel value="ingredients">
          <IngredientsPanel
            ingredients={data.ingredients}
            servings={servings}
            scale={scale}
            checkedIndices={checkedIndices}
            onServingsChange={(next) => setServings(clampServings(next))}
            onToggle={toggleIngredient}
            onClear={() => setCheckedIndices(new Set())}
          />
        </TabPanel>

        <TabPanel value="steps">
          <StepsPanel
            steps={data.steps}
            activeStep={activeStep}
            completedSteps={completedSteps}
            view={stepsView}
            onViewChange={setStepsView}
            onSelectStep={setActiveStep}
            onAdvance={advanceStep}
          />
        </TabPanel>

        {data.nutrition ? (
          <TabPanel value="nutrition">
            <NutritionPanel nutrition={data.nutrition} />
          </TabPanel>
        ) : null}
      </Tabs>

      {data.sourceHref ? (
        <SourceFooter href={data.sourceHref} label={data.sourceLabel} />
      ) : null}
    </section>
  );
};

/**
A compact, tabbed live recipe card for chat replies built with Fluid Functionalism primitives: checkable ingredients scaled to any serving count, a step-by-step cooking mode with built-in timers (plus a full numbered list view), per-serving nutrition facts table, and a link back to the real recipe page.
*/
export const RecipeCard = ({
  state,
  dish,
  data,
  initialServings,
  error:
    errorMessage = "The recipe search didn't answer. Try again in a moment.",
  className,
}: {
  readonly state: RecipeCardState;
  readonly dish?: string;
  readonly data?: RecipeData;
  readonly initialServings?: number;
  readonly error?: string;
  readonly className?: string;
}) => {
  if (state === "error") {
    return (
      <RecipeError dish={dish} message={errorMessage} className={className} />
    );
  }
  if (state !== "ready" || !data) {
    return (
      <RecipeCardSkeleton
        dish={dish}
        streaming={state === "streaming"}
        className={className}
      />
    );
  }
  return (
    <ReadyRecipeCard
      key={`${data.dish}:${initialServings ?? data.servings}`}
      data={data}
      initialServings={initialServings}
      className={className}
    />
  );
};
