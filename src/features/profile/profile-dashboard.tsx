"use client";

import { useMemo, useState } from "react";
import {
  Award,
  Brain,
  Clock,
  Swords,
  Trophy,
  User,
  Zap,
} from "lucide-react";

import { Progress } from "@/components/ui/progress";
import type { ProfileSummary } from "@/features/profile/service";
import { cn } from "@/lib/utils";

type ProfileTab = "Overview" | "Activity" | "Concepts" | "Achievements";

const tabs: ProfileTab[] = ["Overview", "Activity", "Concepts", "Achievements"];

const activityMeta = {
  focus: { icon: Clock, tone: "text-focus", bg: "bg-focus/10 border-focus/20" },
  challenge: { icon: Swords, tone: "text-challenge", bg: "bg-challenge/10 border-challenge/20" },
  revision: { icon: Brain, tone: "text-revision", bg: "bg-revision/10 border-revision/20" },
};

function formatMinutes(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins}m`;
  return `${hours}h ${mins}m`;
}

function heatColor(level: number) {
  if (level >= 4) return "bg-focus border-focus/40";
  if (level === 3) return "bg-focus/70 border-focus/30";
  if (level === 2) return "bg-focus/35 border-focus/20";
  if (level === 1) return "bg-focus/15 border-focus/15";
  return "bg-white/[0.02] border-white/5";
}

export function ProfileDashboard({ data }: { data: ProfileSummary }) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("Overview");
  const heatmapWeeks = useMemo(() => {
    const weeks = [];
    for (let index = 0; index < data.heatmap.length; index += 7) {
      weeks.push(data.heatmap.slice(index, index + 7));
    }
    return weeks;
  }, [data.heatmap]);

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--focus)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-14rem] top-[-12rem] size-[34rem] rounded-full bg-ai/18 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-focus/10 blur-[130px]" />

      <div className="relative space-y-5">
        <section className="learnos-card p-5">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-4">
              <div className="grid size-16 place-items-center overflow-hidden rounded-2xl border border-ai/30 bg-ai/10 shadow-[0_0_30px_rgba(168,85,247,0.25)]">
                {data.user.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img alt="" className="size-full object-cover" src={data.user.image} />
                ) : (
                  <User className="size-8 text-ai" />
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-ai">
                  Kairos profile
                </p>
                <h1 className="mt-1 flex flex-wrap items-center gap-2 text-3xl font-semibold tracking-tight">
                  {data.user.name}
                  <span className="rounded-lg border border-ai/30 bg-ai/15 px-2 py-1 text-xs text-ai">
                    Kairos Pro
                  </span>
                </h1>
                <p className="mt-1 text-xs text-white/45">
                  Joined {new Date(data.user.joinedAt).toLocaleDateString()} /{" "}
                  {data.user.currentLevel ?? "Learning level not set"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 rounded-2xl border border-white/10 bg-black/20 p-4 sm:grid-cols-4">
              <HeaderStat label="Rank" value={`#${data.stats.rank.toLocaleString()}`} tone="revision" />
              <HeaderStat label="XP" value={data.stats.xp.toLocaleString()} tone="ai" />
              <HeaderStat label="Solved" value={String(data.stats.challengesSolved)} tone="challenge" />
              <HeaderStat label="Streak" value={`${data.stats.streak}d`} tone="focus" />
            </div>
          </div>
        </section>

        {data.isEmpty ? (
          <Panel className="p-6 text-center">
            <Zap className="mx-auto size-8 text-ai" />
            <h2 className="mt-3 text-2xl font-semibold">Your profile is waiting for proof</h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-white/50">
              Complete a focus session or pass a challenge. Kairos will build your
              rank, heatmap, activity, achievements, and concept mastery from real data.
            </p>
          </Panel>
        ) : null}

        <div className="flex w-fit flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
          {tabs.map((tab) => (
            <button
              className={cn(
                "rounded-xl px-4 py-2 text-xs font-bold transition",
                activeTab === tab
                  ? "bg-ai text-white shadow-[0_0_18px_rgba(168,85,247,0.25)]"
                  : "text-white/45 hover:bg-white/[0.04] hover:text-white",
              )}
              key={tab}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === "Overview" ? (
          <section className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-8">
              <StatsGrid data={data} />
              <HeatmapPanel heatmapWeeks={heatmapWeeks} />
            </div>
            <div className="space-y-4 lg:col-span-4">
              <RecentActivity activities={data.recentActivity.slice(0, 5)} />
              <BadgePreview badges={data.badges.slice(0, 4)} />
            </div>
          </section>
        ) : null}

        {activeTab === "Activity" ? (
          <section className="grid gap-4 lg:grid-cols-[1fr_360px]">
            <HeatmapPanel heatmapWeeks={heatmapWeeks} />
            <RecentActivity activities={data.recentActivity} />
          </section>
        ) : null}

        {activeTab === "Concepts" ? <ConceptMastery concepts={data.conceptMastery} /> : null}

        {activeTab === "Achievements" ? <BadgePreview badges={data.badges} expanded /> : null}
      </div>
    </div>
  );
}

function HeaderStat({
  label,
  tone,
  value,
}: {
  label: string;
  value: string;
  tone: "ai" | "focus" | "challenge" | "revision";
}) {
  const toneClass = {
    ai: "text-ai",
    challenge: "text-challenge",
    focus: "text-focus",
    revision: "text-revision",
  }[tone];
  return (
    <div>
      <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-white/35">
        {label}
      </span>
      <span className={cn("text-lg font-extrabold", toneClass)}>{value}</span>
    </div>
  );
}

function StatsGrid({ data }: { data: ProfileSummary }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Clock} label="Focus time" value={formatMinutes(data.stats.focusMinutes)} tone="focus" />
      <Metric icon={Swords} label="Accuracy" value={`${data.stats.accuracy}%`} tone="challenge" />
      <Metric icon={Brain} label="Concepts mastered" value={String(data.stats.conceptsMastered)} tone="ai" />
      <Metric icon={Award} label="Badges" value={String(data.stats.badgesUnlocked)} tone="revision" />
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  tone,
  value,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  tone: "ai" | "focus" | "challenge" | "revision";
}) {
  const toneClass = {
    ai: "text-ai",
    challenge: "text-challenge",
    focus: "text-focus",
    revision: "text-revision",
  }[tone];
  return (
    <Panel>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
        <Icon className={cn("size-6", toneClass)} />
      </div>
    </Panel>
  );
}

function HeatmapPanel({
  heatmapWeeks,
}: {
  heatmapWeeks: ProfileSummary["heatmap"][];
}) {
  return (
    <Panel>
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-focus">
        Activity heatmap
      </p>
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="grid w-max grid-flow-col gap-1.5">
          {heatmapWeeks.map((week, weekIndex) => (
            <div className="grid grid-rows-7 gap-1.5" key={weekIndex}>
              {week.map((day) => (
                <span
                  className={cn("size-3 rounded border", heatColor(day.level))}
                  key={day.date}
                  title={`${day.date}: ${day.minutes}m, ${day.challenges} challenges, ${day.revisions} revisions`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-[10px] font-semibold text-white/35">
        <span>Last 105 days</span>
        <span className="flex items-center gap-1">
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <span className={cn("size-2.5 rounded border", heatColor(level))} key={level} />
          ))}
          More
        </span>
      </div>
    </Panel>
  );
}

function RecentActivity({
  activities,
}: {
  activities: ProfileSummary["recentActivity"];
}) {
  return (
    <Panel>
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-ai">
        Recent activity
      </p>
      <div className="mt-4 space-y-3">
        {activities.length ? (
          activities.map((activity) => {
            const meta = activityMeta[activity.type];
            const Icon = meta.icon;
            return (
              <a className="flex gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-ai/25 hover:bg-ai/10" href={activity.href} key={activity.id}>
                <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl border", meta.bg, meta.tone)}>
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-white">{activity.title}</span>
                  <span className="mt-1 block text-xs text-white/45">{activity.description}</span>
                  <span className="mt-1 block text-[10px] text-white/30">
                    {new Date(activity.createdAt).toLocaleString()}
                  </span>
                </span>
              </a>
            );
          })
        ) : (
          <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/45">
            No activity yet.
          </p>
        )}
      </div>
    </Panel>
  );
}

function BadgePreview({
  badges,
  expanded = false,
}: {
  badges: ProfileSummary["badges"];
  expanded?: boolean;
}) {
  return (
    <Panel>
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-warning">
        Achievements
      </p>
      <div className={cn("mt-4 grid gap-3", expanded ? "sm:grid-cols-2 xl:grid-cols-3" : "")}>
        {badges.length ? (
          badges.map((badge) => (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3" key={badge.id}>
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-semibold">{badge.title}</p>
                <Trophy className={cn("size-4", badge.state === "unlocked" ? "text-warning" : "text-white/25")} />
              </div>
              <p className="mt-1 text-xs text-white/40">{badge.requirementText}</p>
              <Progress className="mt-3 h-1.5 bg-white/10" value={badge.progress} />
            </div>
          ))
        ) : (
          <p className="text-sm text-white/45">No badges yet.</p>
        )}
      </div>
    </Panel>
  );
}

function ConceptMastery({
  concepts,
}: {
  concepts: ProfileSummary["conceptMastery"];
}) {
  return (
    <Panel>
      <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-ai">
        Concept mastery
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {concepts.length ? (
          concepts.map((concept) => (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4" key={concept.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{concept.title}</p>
                  <p className="mt-1 text-xs text-white/35">
                    {concept.type}
                    {concept.belt ? ` / ${concept.belt} belt` : ""}
                  </p>
                </div>
                <span className="text-sm font-bold text-focus">{concept.understandingScore}%</span>
              </div>
              <div className="mt-3 space-y-2">
                <ScoreBar label="Understanding" value={concept.understandingScore} />
                <ScoreBar label="Confidence" value={concept.confidenceScore} />
                <ScoreBar label="Retention" value={concept.retentionScore} />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm text-white/45">No concept mastery records yet.</p>
        )}
      </div>
    </Panel>
  );
}

function ScoreBar({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-[11px] text-white/40">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <Progress className="h-1.5 bg-white/10" value={value} />
    </div>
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
