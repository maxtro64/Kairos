"use client";

import Link from "next/link";
import { useTransition } from "react";
import {
  AlertTriangle,
  Bell,
  Brain,
  Clock,
  Flame,
  Play,
  Plus,
  Radio,
  Swords,
  TrendingUp,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  LearnOSCard,
  LearnOSListItem,
  LearnOSMetric,
  LearnOSPanel,
  LearnOSSectionTitle,
} from "@/components/ui/learnos";
import type { DashboardCommandCenter } from "@/features/dashboard/service";
import { ProgressRing } from "./dashboard-panel";

type BeginnerDashboardProps = {
  commandCenter: DashboardCommandCenter | null;
  failed?: boolean;
};

function greetingForNow() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";
  return "Good Evening";
}

export function BeginnerDashboard({ commandCenter, failed = false }: BeginnerDashboardProps) {
  const [isPending, startTransition] = useTransition();
  const mission = commandCenter?.mission ?? null;
  const firstName = commandCenter?.userName?.split(" ")[0] ?? "Learner";
  const activeGoal = mission?.activeGoal?.title ?? "No active goal yet";
  const nextStep = mission?.steps.find((step) => !step.completed) ?? mission?.steps[0] ?? null;
  const nextHref = nextStep?.href ?? "/goals";

  function startMission() {
    startTransition(async () => {
      const response = await fetch("/api/mission/start", { method: "POST" });
      if (!response.ok) {
        window.location.href = nextHref;
        return;
      }
      const data = (await response.json()) as { nextHref?: string };
      window.location.href = data.nextHref ?? nextHref;
    });
  }

  if (failed) {
    return (
      <div className="learnos-page">
        <LearnOSPanel className="min-h-[360px]" glow="challenge">
          <p className="learnos-kicker text-challenge">Command center degraded</p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-5xl">
            Dashboard data is temporarily unavailable.
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
            Kairos could not compute today&apos;s mission. Use Focus or Revision from the sidebar
            while the command center reconnects.
          </p>
          <Link href="/focus">
            <Button className="mt-6" variant="focus">
              Continue Learning
              <Play className="size-4 fill-current" />
            </Button>
          </Link>
        </LearnOSPanel>
      </div>
    );
  }

  if (!mission || mission.isEmpty) {
    return (
      <div className="learnos-page">
        <LearnOSPanel className="min-h-[420px]" glow="ai">
          <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-center">
            <div>
              <p className="learnos-kicker text-ai">Dashboard / Mission</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {greetingForNow()}, {firstName}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">
                Kairos needs one real learning goal before it can compute your mission. Create a
                goal, add a roadmap, then the dashboard will start surfacing study, revision, and
                challenge targets from your own progress.
              </p>
              <Link href="/goals">
                <Button className="mt-6" variant="ai">
                  <Plus className="size-4" />
                  Create first goal
                </Button>
              </Link>
            </div>
            <LearnOSCard>
              <p className="learnos-kicker text-revision">Zero state</p>
              <h2 className="mt-2 text-xl font-bold text-white">No mission yet</h2>
              <p className="mt-3 text-sm leading-6 text-white/50">
                Missions are generated from active roadmaps, weak concepts, due revisions, and
                challenge readiness. No fake tasks here.
              </p>
            </LearnOSCard>
          </div>
        </LearnOSPanel>
      </div>
    );
  }

  return (
    <div className="learnos-page">
      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <LearnOSPanel className="min-h-[360px]" glow="ai">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <p className="learnos-kicker text-ai">Dashboard / Mission</p>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                {greetingForNow()}, {firstName}
              </h1>
              <p className="mt-3 text-sm leading-6 text-white/55">
                Today is generated from your roadmap, weak areas, revision due items, and
                challenge readiness. Follow the proof loop, not busywork.
              </p>
            </div>
            <Link href="/achievements">
              <Button className="w-full sm:w-auto" size="sm" variant="secondary">
                View Achievements
              </Button>
            </Link>
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_260px]">
            <div>
              <LearnOSSectionTitle eyebrow="Today's mission">What should I do now?</LearnOSSectionTitle>
              <div className="mt-4 space-y-3">
                {mission.steps.map((step, index) => (
                  <LearnOSListItem
                    key={step.id}
                    marker={step.completed ? "Done" : index + 1}
                    tone={
                      step.type === "challenge"
                        ? "challenge"
                        : step.type === "revision"
                          ? "ai"
                          : "success"
                    }
                  >
                    <Link className="block min-w-0" href={step.href}>
                      <span className="block text-xs font-bold uppercase tracking-[0.16em] text-white/45">
                        {step.label}
                      </span>
                      <span className="block truncate text-sm font-bold text-white">{step.title}</span>
                      {"feedback" in step && step.feedback ? (
                        <span className="mt-1 block truncate text-xs text-white/42">{step.feedback}</span>
                      ) : null}
                    </Link>
                  </LearnOSListItem>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-xs text-white/42">Next action</p>
                  <p className="max-w-[34rem] truncate text-sm font-bold text-white">
                    {nextStep?.title ?? "Create a roadmap target"}
                  </p>
                  <p className="mt-2 text-xs text-white/42">Estimated time</p>
                  <p className="text-lg font-extrabold text-white">
                    {Math.floor(mission.estimatedMinutes / 60)}h {mission.estimatedMinutes % 60}m
                  </p>
                </div>
                <Button
                  className="w-full px-8 sm:w-auto"
                  disabled={isPending}
                  onClick={startMission}
                  variant="ai"
                >
                  Start Mission
                  <Play className="size-4 fill-current" />
                </Button>
              </div>
            </div>

            <LearnOSCard className="flex flex-col justify-between">
              <div>
                <p className="learnos-kicker text-revision">Active goal</p>
                <h2 className="mt-2 text-xl font-bold text-white">{activeGoal}</h2>
                <p className="mt-2 text-xs leading-5 text-white/45">
                  {mission.activeGoal?.subjects?.length
                    ? mission.activeGoal.subjects.join(" / ")
                    : mission.activeRoadmap?.title ?? "Roadmap in progress"}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-center">
                <ProgressRing value={mission.progress} label={`${mission.progress}%`} />
              </div>
              <p className="mt-3 text-center text-xs font-semibold text-focus">
                Mission progress
              </p>
            </LearnOSCard>
          </div>
        </LearnOSPanel>

        <LearnOSPanel glow="revision">
          <LearnOSSectionTitle eyebrow="Smart reminders">Action queue</LearnOSSectionTitle>
          <div className="mt-4 space-y-3">
            {mission.revisionDue.map((item) => (
              <ReminderItem
                actionHref="/revision"
                actionLabel="Revise Now"
                icon={Brain}
                key={item.id}
                meta={item.title}
                title="Revision due"
                tone="revision"
              />
            ))}
            {mission.weakAreas.map((item) => (
              <ReminderItem
                icon={AlertTriangle}
                key={item.id}
                meta={`${item.title} / ${item.reason}`}
                title="Weak area"
                tone="challenge"
              />
            ))}
            {mission.challengeReady.map((item) => (
              <ReminderItem
                actionHref="/challenges"
                actionLabel="Attempt Challenge"
                icon={Swords}
                key={item.id}
                meta={item.title}
                title="Challenge ready"
                tone="focus"
              />
            ))}
            {!mission.revisionDue.length && !mission.weakAreas.length && !mission.challengeReady.length ? (
              <ReminderItem icon={Flame} title="Clear queue" meta="Start with your next study target" tone="ai" />
            ) : null}
          </div>
          <Link href="/notifications">
            <Button className="mt-5 w-full" variant="secondary">
              View All Notifications
            </Button>
          </Link>
        </LearnOSPanel>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <LearnOSMetric delta="from completed sessions" icon={Clock} label="Focus today" tone="focus" value={`${mission.completedMinutesToday}m`} />
        <LearnOSMetric delta="active proof targets" icon={Swords} label="Challenges today" tone="challenge" value={`${mission.completedChallengesToday}`} />
        <LearnOSMetric delta="from mastery engine" icon={TrendingUp} label="Goal progress" tone="revision" value={`${mission.activeGoal?.progress ?? 0}%`} />
        <LearnOSMetric delta="needs action" icon={Flame} label="Unread signals" tone="ai" value={`${mission.unreadNotifications}`} />
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <SignalPanel icon={AlertTriangle} items={mission.weakAreas.map((item) => [item.title, `${item.score}%`])} title="Weak areas" tone="danger" />
        <SignalPanel icon={Brain} items={mission.revisionDue.map((item) => [item.title, `${item.score}%`])} title="Revision due" tone="ai" />
        <SignalPanel icon={Swords} items={mission.challengeReady.map((item) => [item.title, "Start"])} title="Challenge ready" tone="challenge" />
      </section>

      <section className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr_0.8fr]">
        <WeakConceptsPanel concepts={commandCenter?.weakConcepts ?? []} />
        <LearningHealthPanel health={commandCenter?.learningHealth ?? null} />
        <AchievementPreviewPanel preview={commandCenter?.achievementPreview ?? null} />
      </section>

      <NotificationPreviewPanel notifications={commandCenter?.notifications ?? []} />
    </div>
  );
}

function ReminderItem({
  actionHref,
  actionLabel,
  icon: Icon,
  meta,
  title,
  tone,
}: {
  actionHref?: string;
  actionLabel?: string;
  icon: typeof Brain;
  title: string;
  meta: string;
  tone: "ai" | "focus" | "challenge" | "revision";
}) {
  const toneClass = {
    ai: "text-ai bg-ai/10",
    focus: "text-focus bg-focus/10",
    challenge: "text-challenge bg-challenge/10",
    revision: "text-revision bg-revision/10",
  }[tone];

  return (
    <div className="flex items-center gap-3 rounded-xl border border-white/5 bg-white/[0.025] p-3">
      <span className={`grid size-9 place-items-center rounded-xl ${toneClass}`}>
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-white">{title}</p>
        <p className="truncate text-xs text-white/42">{meta}</p>
      </div>
      {actionHref ? (
        <Link
          className="shrink-0 rounded-lg border border-white/10 px-2 py-1 text-[10px] font-bold text-white/70 transition hover:border-white/20 hover:text-white"
          href={actionHref}
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}

function SignalPanel({
  icon: Icon,
  items,
  title,
  tone,
}: {
  icon: typeof AlertTriangle;
  title: string;
  items: Array<[string, string]>;
  tone: "ai" | "challenge" | "danger";
}) {
  const toneClass = {
    ai: "text-ai",
    challenge: "text-challenge",
    danger: "text-destructive",
  }[tone];

  return (
    <LearnOSPanel glow={tone === "challenge" ? "challenge" : tone === "ai" ? "ai" : "none"}>
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <Icon className={`size-4 ${toneClass}`} />
        <h3 className="text-sm font-bold tracking-wide text-white">{title}</h3>
      </div>
      <div className="mt-3 space-y-3">
        {items.length ? (
          items.map(([label, value]) => (
            <div className="flex items-center justify-between gap-3 text-xs" key={label}>
              <span className="truncate font-medium text-white/70">{label}</span>
              <span className={`shrink-0 font-extrabold ${toneClass}`}>{value}</span>
            </div>
          ))
        ) : (
          <p className="text-xs text-white/42">Nothing urgent here.</p>
        )}
      </div>
    </LearnOSPanel>
  );
}

function WeakConceptsPanel({
  concepts,
}: {
  concepts: NonNullable<DashboardCommandCenter["weakConcepts"]>;
}) {
  return (
    <LearnOSPanel glow="challenge">
      <LearnOSSectionTitle eyebrow="Understanding health">Top weak concepts</LearnOSSectionTitle>
      <div className="mt-4 space-y-3">
        {concepts.length ? (
          concepts.map((concept) => (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3" key={concept.id}>
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-bold text-white">{concept.concept}</p>
                {concept.revisionDue ? (
                  <span className="rounded-full bg-revision/15 px-2 py-0.5 text-[10px] font-bold text-revision">
                    Revision due
                  </span>
                ) : null}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-[11px] text-white/50">
                <Score label="Mastery" value={concept.mastery} />
                <Score label="Confidence" value={concept.confidence} />
                <Score label="Retention" value={concept.retention} />
              </div>
            </div>
          ))
        ) : (
          <p className="text-sm leading-6 text-white/45">
            No weak concept signals yet. Complete challenges and revisions to build the map.
          </p>
        )}
      </div>
    </LearnOSPanel>
  );
}

function LearningHealthPanel({
  health,
}: {
  health: DashboardCommandCenter["learningHealth"] | null;
}) {
  const items = [
    ["Mastery", health?.mastery ?? 0],
    ["Retention", health?.retention ?? 0],
    ["Confidence", health?.confidence ?? 0],
    ["Consistency", health?.consistency ?? 0],
  ] as const;

  return (
    <LearnOSPanel glow="revision">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <Radio className="size-4 text-revision" />
        <h3 className="text-sm font-bold tracking-wide text-white">Learning health</h3>
      </div>
      <div className="mt-4 space-y-3">
        {items.map(([label, value]) => (
          <div key={label}>
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white/60">{label}</span>
              <span className="font-extrabold text-white">{value}%</span>
            </div>
            <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full bg-revision" style={{ width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>
    </LearnOSPanel>
  );
}

function AchievementPreviewPanel({
  preview,
}: {
  preview: DashboardCommandCenter["achievementPreview"] | null;
}) {
  const achievement = preview?.closest ?? preview?.recent ?? null;

  return (
    <LearnOSPanel glow="focus">
      <div className="flex items-center gap-2 border-b border-white/10 pb-3">
        <Trophy className="size-4 text-focus" />
        <h3 className="text-sm font-bold tracking-wide text-white">Achievement preview</h3>
      </div>
      {achievement ? (
        <div className="mt-4 rounded-xl border border-white/10 bg-white/[0.03] p-3">
          <p className="text-sm font-bold text-white">{achievement.title}</p>
          <p className="mt-1 text-xs leading-5 text-white/45">{achievement.requirement}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-focus" style={{ width: `${achievement.progress}%` }} />
          </div>
          <p className="mt-2 text-xs font-bold text-focus">{achievement.progress}% complete</p>
        </div>
      ) : (
        <p className="mt-4 text-sm leading-6 text-white/45">
          Start a session or challenge to unlock your first badge.
        </p>
      )}
    </LearnOSPanel>
  );
}

function NotificationPreviewPanel({
  notifications,
}: {
  notifications: DashboardCommandCenter["notifications"];
}) {
  return (
    <LearnOSPanel glow="ai">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <Bell className="size-4 text-ai" />
          <h3 className="text-sm font-bold tracking-wide text-white">Latest reminders</h3>
        </div>
        <Link className="text-xs font-bold text-ai" href="/notifications">
          View all
        </Link>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {notifications.length ? (
          notifications.map((notification) => (
            <Link
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3 transition hover:border-ai/30 hover:bg-ai/10"
              href={notification.actionHref ?? "/notifications"}
              key={notification.id}
            >
              <p className="truncate text-sm font-bold text-white">{notification.title}</p>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-white/45">{notification.body}</p>
            </Link>
          ))
        ) : (
          <p className="text-sm leading-6 text-white/45">
            No urgent reminders. Kairos will surface revision, challenge, and mission nudges here.
          </p>
        )}
      </div>
    </LearnOSPanel>
  );
}

function Score({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white/[0.035] p-2">
      <p>{label}</p>
      <p className="mt-1 text-sm font-extrabold text-white">{value}%</p>
    </div>
  );
}
