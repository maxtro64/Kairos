import Link from "next/link";
import { Route, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import { LearnOSPanel, LearnOSSectionTitle } from "@/components/ui/learnos";
import { LearningTree } from "@/features/roadmap/learning-tree";

export default function LearningTreePage() {
  return (
    <div className="learnos-page">
      <LearnOSPanel glow="ai">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <p className="learnos-kicker text-ai">Learning Tree</p>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
              Follow the next unlocked proof path.
            </h1>
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              This view is for execution: start focus, revise weak nodes, attempt ready
              challenges, and open notes from the same learning map.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Link href="/dashboard">
              <Button variant="secondary">
                <Target className="size-4" />
                Today&apos;s Mission
              </Button>
            </Link>
            <Link href="/goals">
              <Button variant="ghost">
                <Route className="size-4" />
                Manage Goals
              </Button>
            </Link>
          </div>
        </div>
      </LearnOSPanel>

      <LearnOSPanel glow="revision">
        <LearnOSSectionTitle eyebrow="Progress map">
          Goal → Roadmap → Task → Subtask
        </LearnOSSectionTitle>
        <div className="mt-5">
          <LearningTree />
        </div>
      </LearnOSPanel>
    </div>
  );
}
