"use client";

// eslint-disable-next-line react-doctor/use-lazy-motion -- the app imports motion directly everywhere, so LazyMotion here would save nothing
import { motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { CarouselDots } from "@/components/ui/carousel-dots";
import { AreaChartCard } from "@/features/area-chart/components/area-chart-card";
import { BarChartCard } from "@/features/bar-chart/components/bar-chart-card";
import { CandlestickCard } from "@/features/candlestick/components/candlestick-card";
import CodeBlockCard from "@/features/code-block/components/code-block-card";
import ConverterCard from "@/features/converter/components/converter-card";
import { CryptoCard } from "@/features/crypto/components/crypto-card";
import DiffCard from "@/features/diff/components/diff-card";
import FileTreeCard from "@/features/file-tree/components/file-tree-card";
import { BoardingPassCard } from "@/features/flights/components/boarding-pass-card";
import { ForecastCard } from "@/features/forecast/components/forecast-card";
import GalleryNews from "@/features/home/components/gallery-news";
import GalleryQuote from "@/features/home/components/gallery-quote";
import {
  GALLERY_AREA_CHART,
  GALLERY_BAR_CHART,
  GALLERY_BITCOIN,
  GALLERY_BOARDING_PASS,
  GALLERY_CANDLESTICK,
  GALLERY_CODE,
  GALLERY_CONVERTER,
  GALLERY_DIFF,
  GALLERY_FILE_TREE,
  GALLERY_FORECAST,
  GALLERY_NFL_SCOREBOARD,
  GALLERY_PIE_CHART,
  GALLERY_RADAR_CHART,
  GALLERY_RADIAL_CHART,
  GALLERY_RECIPE,
  GALLERY_SCOREBOARD,
  GALLERY_STACK_TRACE,
  GALLERY_TERMINAL,
  GALLERY_WEATHER,
} from "@/features/home/gallery-snapshot";
import NflScoreboardCard from "@/features/nfl-scoreboard/components/nfl-scoreboard-card";
import { PieChartCard } from "@/features/pie-chart/components/pie-chart-card";
import { RadarChartCard } from "@/features/radar-chart/components/radar-chart-card";
import { RadialChartCard } from "@/features/radial-chart/components/radial-chart-card";
import { RecipeCard } from "@/features/recipe/components/recipe-card";
import ScoreboardCard from "@/features/scoreboard/components/scoreboard-card";
import StackTraceCard from "@/features/stack-trace/components/stack-trace-card";
import TerminalCard from "@/features/terminal/components/terminal-card";
import { WeatherCard } from "@/features/weather/components/weather-card";
import { spring } from "@/lib/springs";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
How long each card stays up before the next: long enough to read one.
*/
const SLIDE_MS = 5000;

const SLIDE_WIDTH = {
  code: "max-w-xl",
  list: "max-w-lg",
  scoreboard: "max-w-[500px]",
  ticket: "max-w-2xl",
  tile: "max-w-md",
} as const;

/**
The shipped cards, in nav order, each in the one version the gallery shows.
*/
const SLIDES: readonly {
  href: string;
  label: string;
  card: ReactNode;
  /**
  Omitted, the slide is a tile.
  */
  width?: keyof typeof SLIDE_WIDTH;
}[] = [
  { card: <GalleryQuote />, href: "/docs/quote", label: "Quote" },
  {
    card: <CandlestickCard state="ready" data={GALLERY_CANDLESTICK} />,
    href: "/docs/candlestick",
    label: "Candlestick",
  },
  {
    card: <CryptoCard state="ready" data={GALLERY_BITCOIN} />,
    href: "/docs/crypto",
    label: "Crypto",
  },
  {
    card: <ScoreboardCard state="ready" data={GALLERY_SCOREBOARD} />,
    href: "/docs/scoreboard",
    label: "NBA scoreboard",
    width: "scoreboard",
  },
  {
    card: <NflScoreboardCard state="ready" data={GALLERY_NFL_SCOREBOARD} />,
    href: "/docs/nfl-scoreboard",
    label: "NFL scoreboard",
    width: "scoreboard",
  },
  {
    card: <WeatherCard state="ready" data={GALLERY_WEATHER} />,
    href: "/docs/weather",
    label: "Weather",
  },
  {
    card: <ForecastCard state="ready" data={GALLERY_FORECAST} view="hourly" />,
    href: "/docs/forecast",
    label: "Forecast",
  },
  {
    card: <BoardingPassCard state="ready" data={GALLERY_BOARDING_PASS} />,
    href: "/docs/flights",
    label: "Flights",
    width: "ticket",
  },
  {
    card: <ConverterCard {...GALLERY_CONVERTER} />,
    href: "/docs/converter",
    label: "Converter",
  },
  {
    card: <RecipeCard state="ready" data={GALLERY_RECIPE} />,
    href: "/docs/recipe",
    label: "Recipe",
    width: "list",
  },
  {
    card: <GalleryNews />,
    href: "/docs/news",
    label: "News",
    width: "list",
  },
  {
    card: <CodeBlockCard {...GALLERY_CODE} />,
    href: "/docs/code-block",
    label: "Code block",
    width: "code",
  },
  {
    card: <TerminalCard {...GALLERY_TERMINAL} />,
    href: "/docs/terminal",
    label: "Terminal",
    width: "code",
  },
  {
    card: <DiffCard {...GALLERY_DIFF} />,
    href: "/docs/diff",
    label: "Diff",
    width: "code",
  },
  {
    card: <FileTreeCard {...GALLERY_FILE_TREE} />,
    href: "/docs/file-tree",
    label: "File tree",
    width: "code",
  },
  {
    card: <StackTraceCard {...GALLERY_STACK_TRACE} />,
    href: "/docs/stack-trace",
    label: "Stack trace",
    width: "code",
  },
  {
    card: <AreaChartCard state="ready" data={GALLERY_AREA_CHART} />,
    href: "/docs/area-chart",
    label: "Area Chart",
  },
  {
    card: <BarChartCard state="ready" data={GALLERY_BAR_CHART} />,
    href: "/docs/bar-chart",
    label: "Bar Chart",
  },
  {
    card: <PieChartCard state="ready" data={GALLERY_PIE_CHART} />,
    href: "/docs/pie-chart",
    label: "Pie Chart",
  },
  {
    card: <RadarChartCard state="ready" data={GALLERY_RADAR_CHART} />,
    href: "/docs/radar-chart",
    label: "Radar Chart",
  },
  {
    card: <RadialChartCard state="ready" data={GALLERY_RADIAL_CHART} />,
    href: "/docs/radial-chart",
    label: "Radial Chart",
  },
];

/**
The home page's gallery: one card at a time on a single stage, changing on its own. The dots show which card is up and fill while it plays; the stage pauses while the pointer or focus is in it, so a chart can be read without the card moving away. Every card stays mounted and crossfades in place, so the stage never changes size.
*/
export default function GalleryCarousel() {
  const [current, setCurrent] = useState(0);
  const [isHeld, setIsHeld] = useState(false);
  const isReduced = useReducedMotion();
  const shown = SLIDES[current];

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- pointer and focus here only pause the autoplay; the dots and links are the controls
    <section
      aria-roledescription="carousel"
      aria-label="Cards"
      onPointerEnter={() => setIsHeld(true)}
      onPointerLeave={() => setIsHeld(false)}
      onFocus={() => setIsHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setIsHeld(false);
        }
      }}
      className="border-border flex flex-col items-center gap-6 rounded-xl border-2 border-dotted px-4 py-10"
    >
      <div className="grid w-full place-items-center">
        {SLIDES.map((slide, index) => {
          const isShown = index === current;
          return (
            <motion.div
              key={slide.href}
              inert={!isShown}
              aria-hidden={!isShown}
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${SLIDES.length}: ${slide.label}`}
              initial={false}
              animate={{
                opacity: isShown ? 1 : 0,
                y: isShown || isReduced ? 0 : 8,
              }}
              transition={isShown ? spring.slow : spring.slow.exit}
              className={cn(
                "w-full [grid-area:1/1]",
                SLIDE_WIDTH[slide.width ?? "tile"],
                !isShown && "pointer-events-none"
              )}
            >
              {slide.card}
            </motion.div>
          );
        })}
      </div>
      <div className="flex flex-col items-center gap-3">
        <Link
          href={shown.href}
          className="text-muted-foreground hover:text-foreground text-sm transition-colors"
        >
          {shown.label}
        </Link>
        <CarouselDots
          count={SLIDES.length}
          value={current}
          onValueChange={setCurrent}
          autoplay={{ duration: SLIDE_MS, paused: isHeld }}
          getLabel={(index) => `Show the ${SLIDES[index].label} card`}
        />
      </div>
    </section>
  );
}
