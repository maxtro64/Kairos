"use client";

import { RefreshCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LearnOSPanel } from "@/components/ui/learnos";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div className="learnos-page">
      <LearnOSPanel className="min-h-[360px]" glow="challenge">
        <p className="learnos-kicker text-challenge">Dashboard unavailable</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground">
          Kairos could not load your mission.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Your learning data is safe. Retry the dashboard, or open Focus from the sidebar
          while Kairos reconnects to the command center.
        </p>
        <Button className="mt-6" onClick={reset} variant="challenge">
          <RefreshCcw className="size-4" />
          Retry Dashboard
        </Button>
      </LearnOSPanel>
    </div>
  );
}
