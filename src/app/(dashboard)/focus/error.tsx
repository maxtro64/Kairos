"use client";

import Link from "next/link";
import { RefreshCcw, Route, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LearnOSPanel } from "@/components/ui/learnos";

export default function FocusError({ reset }: { reset: () => void }) {
  return (
    <div className="learnos-page">
      <LearnOSPanel className="min-h-[360px]" glow="challenge">
        <p className="learnos-kicker text-challenge">Focus Chamber unavailable</p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground">
          Kairos could not load this focus session.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
          Your saved sessions and notes are still protected. Retry the chamber, or return
          to Mission or Learning Tree to choose another learning node.
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Button onClick={reset} variant="challenge">
            <RefreshCcw className="size-4" />
            Retry Focus
          </Button>
          <Button asChild variant="secondary">
            <Link href="/dashboard">
              <Target className="size-4" />
              Back to Mission
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/learning-tree">
              <Route className="size-4" />
              Learning Tree
            </Link>
          </Button>
        </div>
      </LearnOSPanel>
    </div>
  );
}
