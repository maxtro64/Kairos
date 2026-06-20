"use client";

import { useMemo, useState, useTransition } from "react";
import {
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  RefreshCw,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { BadgeCategory, BadgeState } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

type AchievementBadge = {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  category: BadgeCategory;
  state: BadgeState;
  currentValue: number;
  targetValue: number;
  progress: number;
  requirementText: string;
  unlockedAt: string | Date | null;
};

type Filter = "all" | BadgeState;

const filterLabels: Array<{ label: string; value: Filter }> = [
  { label: "All", value: "all" },
  { label: "Unlocked", value: "unlocked" },
  { label: "In Progress", value: "in_progress" },
  { label: "Locked", value: "locked" },
];

const categoryMeta: Record<
  BadgeCategory,
  { label: string; icon: typeof Trophy; tone: string; glow: string }
> = {
  consistency: {
    label: "Consistency",
    icon: Flame,
    tone: "text-warning",
    glow: "from-warning/20",
  },
  focus: {
    label: "Focus",
    icon: Clock,
    tone: "text-focus",
    glow: "from-focus/20",
  },
  challenges: {
    label: "Challenges",
    icon: Swords,
    tone: "text-challenge",
    glow: "from-challenge/20",
  },
  revision: {
    label: "Revision",
    icon: RefreshCw,
    tone: "text-revision",
    glow: "from-revision/20",
  },
  concepts: {
    label: "Concepts",
    icon: Brain,
    tone: "text-ai",
    glow: "from-ai/20",
  },
  special: {
    label: "Special",
    icon: Sparkles,
    tone: "text-white",
    glow: "from-white/15",
  },
};

async function recalculateBadges() {
  const response = await fetch("/api/achievements/recalculate", { method: "POST" });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Could not recalculate achievements");
  }
  return response.json() as Promise<{ badges: AchievementBadge[] }>;
}

export function AchievementsDashboard({ badges }: { badges: AchievementBadge[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState(badges);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const filteredBadges = useMemo(
    () => items.filter((badge) => filter === "all" || badge.state === filter),
    [filter, items],
  );
  const unlockedCount = items.filter((badge) => badge.state === "unlocked").length;
  const inProgressCount = items.filter((badge) => badge.state === "in_progress").length;
  const completion = items.length ? Math.round((unlockedCount / items.length) * 100) : 0;

  function handleRecalculate() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await recalculateBadges();
        setItems(result.badges);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--warning)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-14rem] top-[-12rem] size-[34rem] rounded-full bg-ai/18 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-warning/10 blur-[130px]" />

      <div className="relative space-y-5">
        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Panel className="p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-warning">
              Achievement system
            </p>
            <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-4xl text-3xl font-semibold tracking-tight sm:text-5xl">
                  Badges are earned from proof, not clicks.
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">
                  Kairos unlocks achievements from real sessions, challenges, revisions,
                  concepts, and consistency signals.
                </p>
              </div>
              <Button disabled={isPending} onClick={handleRecalculate} variant="secondary">
                <RefreshCw className={cn("size-4", isPending && "animate-spin")} />
                Recalculate
              </Button>
            </div>
            {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
          </Panel>

          <Panel>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">
                  Badge completion
                </p>
                <h2 className="mt-2 text-4xl font-semibold text-warning">{completion}%</h2>
                <p className="mt-2 text-sm text-white/50">
                  {unlockedCount} unlocked / {inProgressCount} in progress
                </p>
              </div>
              <Trophy className="size-8 text-warning" />
            </div>
            <Progress className="mt-5 h-2 bg-white/10" value={completion} />
          </Panel>
        </section>

        <section className="grid gap-3 sm:grid-cols-3">
          <SummaryCard icon={CheckCircle2} label="Unlocked" value={unlockedCount} tone="focus" />
          <SummaryCard icon={Shield} label="In progress" value={inProgressCount} tone="revision" />
          <SummaryCard
            icon={Lock}
            label="Locked"
            value={items.filter((badge) => badge.state === "locked").length}
            tone="muted"
          />
        </section>

        <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
          {filterLabels.map((option) => (
            <button
              className={cn(
                "rounded-xl border px-3 py-2 text-xs font-semibold transition",
                filter === option.value
                  ? "border-warning/30 bg-warning/15 text-white"
                  : "border-white/5 bg-white/[0.02] text-white/45 hover:border-white/10 hover:text-white",
              )}
              key={option.value}
              onClick={() => setFilter(option.value)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>

        {items.length === 0 ? (
          <Panel className="p-8 text-center">
            <Trophy className="mx-auto size-10 text-warning" />
            <h2 className="mt-4 text-2xl font-semibold">No achievement data yet</h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-white/50">
              Sign in and start a focus session. Kairos will create locked, in-progress,
              and unlocked badges from real learning activity.
            </p>
          </Panel>
        ) : (
          <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredBadges.map((badge) => (
              <BadgeCard badge={badge} key={badge.badgeKey} />
            ))}
          </section>
        )}
      </div>
    </div>
  );
}

function BadgeCard({ badge }: { badge: AchievementBadge }) {
  const meta = categoryMeta[badge.category];
  const Icon = meta.icon;
  const isUnlocked = badge.state === "unlocked";
  const isLocked = badge.state === "locked";

  return (
    <article
      className={cn(
        "group relative overflow-hidden rounded-[1.35rem] border p-4 text-foreground shadow-[var(--shadow-panel)] backdrop-blur-2xl transition duration-300",
        isUnlocked
          ? "border-warning/25 bg-warning/[0.045] hover:border-warning/45"
          : "border-border bg-card/60 hover:border-ai/20 hover:bg-card-hover",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute right-[-4rem] top-[-5rem] size-40 rounded-full bg-gradient-to-br to-transparent blur-3xl transition group-hover:opacity-100",
          meta.glow,
          isLocked ? "opacity-20" : "opacity-70",
        )}
      />

      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className={cn("text-[10px] uppercase tracking-[0.2em]", meta.tone)}>
            {meta.label}
          </p>
          <h3 className="mt-2 text-base font-semibold">{badge.title}</h3>
        </div>
        <span
          className={cn(
            "grid size-10 place-items-center rounded-2xl border",
            isUnlocked
              ? "border-warning/30 bg-warning/15 text-warning"
              : isLocked
                ? "border-white/5 bg-white/[0.02] text-white/25"
                : "border-white/10 bg-white/[0.05] text-white/55",
          )}
        >
          {isLocked ? <Lock className="size-4" /> : <Icon className="size-4" />}
        </span>
      </div>

      <p className="relative mt-3 min-h-10 text-sm leading-6 text-white/50">
        {badge.description}
      </p>

      <div className="relative mt-4 rounded-2xl border border-white/10 bg-black/20 p-3">
        <div className="flex items-center justify-between gap-3 text-[11px] text-white/45">
          <span className="truncate">{badge.requirementText}</span>
          <span className="shrink-0">
            {isUnlocked ? "Completed" : `${badge.currentValue} / ${badge.targetValue}`}
          </span>
        </div>
        <Progress className="mt-3 h-2 bg-white/10" value={badge.progress} />
        <div className="mt-3 flex items-center justify-between text-[11px]">
          <span className={stateClass(badge.state)}>{stateLabel(badge.state)}</span>
          {isUnlocked && badge.unlockedAt ? (
            <span className="text-focus">Unlocked {formatDate(badge.unlockedAt)}</span>
          ) : (
            <span className="text-white/30">{badge.progress}%</span>
          )}
        </div>
      </div>
    </article>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  tone,
  value,
}: {
  icon: typeof Trophy;
  label: string;
  value: number;
  tone: "focus" | "revision" | "muted";
}) {
  const toneClass = {
    focus: "text-focus",
    revision: "text-revision",
    muted: "text-white/35",
  }[tone];

  return (
    <Panel>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
          <p className="mt-2 text-3xl font-semibold">{value}</p>
        </div>
        <Icon className={cn("size-6", toneClass)} />
      </div>
    </Panel>
  );
}

function Panel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "learnos-card p-4 text-foreground",
        className,
      )}
    >
      {children}
    </section>
  );
}

function stateLabel(state: BadgeState) {
  if (state === "unlocked") return "Unlocked";
  if (state === "in_progress") return "In progress";
  return "Locked";
}

function stateClass(state: BadgeState) {
  if (state === "unlocked") return "text-focus";
  if (state === "in_progress") return "text-revision";
  return "text-white/35";
}

function formatDate(value: string | Date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
}
