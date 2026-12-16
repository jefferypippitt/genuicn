"use client";

import { useState } from "react";
import { TabsSubtle, TabsSubtleItem } from "@/components/ui/tabs-subtle";
import NflScoreboardCard from "@/features/nfl-scoreboard/components/nfl-scoreboard-card";
import playoff from "./snapshot/playoff.json";
import regular from "./snapshot/regular.json";
import superBowl from "./snapshot/super-bowl.json";
import upcoming from "./snapshot/upcoming.json";
import type { NflScoreboardData } from "@/features/nfl-scoreboard/nfl-scoreboard-schema";

const PHASES = [
  {
    caption: "Before kickoff, 49ers at Chargers",
    data: upcoming,
    label: "Before the game",
  },
  {
    caption: "An ordinary regular-season game has no stage line",
    data: regular,
    label: "Regular season",
  },
  {
    caption: "AFC Championship, Patriots at Broncos",
    data: playoff,
    label: "Playoffs",
  },
  {
    caption: "Super Bowl LX, Seahawks vs. Patriots",
    data: superBowl,
    label: "Super Bowl",
  },
] as const;

export default function GameGallery() {
  const [selected, setSelected] = useState(0);
  const { caption, data } = PHASES[selected];
  return (
    <div className="flex flex-col gap-4">
      <TabsSubtle selectedIndex={selected} onSelect={setSelected}>
        {PHASES.map((phase, index) => (
          <TabsSubtleItem key={phase.label} index={index} label={phase.label} />
        ))}
      </TabsSubtle>
      <figure className="flex flex-col gap-2">
        <NflScoreboardCard state="ready" data={data as NflScoreboardData} />
        <figcaption className="text-muted-foreground">{caption}</figcaption>
      </figure>
    </div>
  );
}
