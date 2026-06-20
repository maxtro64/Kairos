"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Brain,
  ChevronDown,
  ChevronRight,
  Clock3,
  FileText,
  Network,
  Play,
  Sparkles,
  Target,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { TaskWorkspaceData } from "@/features/tasks/service";
import { cn } from "@/lib/utils";

type TaskWorkspaceProps = {
  initialTasks: TaskWorkspaceData;
};

const statusMeta = {
  not_started: { label: "Not started", className: "border-white/10 bg-white/[0.04] text-white/45" },
  learning: { label: "Learning", className: "border-revision/25 bg-revision/10 text-revision" },
  needs_revision: { label: "Needs revision", className: "border-challenge/25 bg-challenge/10 text-challenge" },
  challenged: { label: "Challenged", className: "border-ai/25 bg-ai/10 text-ai" },
  mastered: { label: "Mastered", className: "border-focus/25 bg-focus/10 text-focus" },
  flagged: { label: "Flagged", className: "border-challenge/25 bg-challenge/10 text-challenge" },
} as const;

export function TaskWorkspace({ initialTasks }: TaskWorkspaceProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(
    Object.fromEntries(initialTasks.slice(0, 2).map((task) => [task.id, true])),
  );
  const currentTask = useMemo(
    () =>
      initialTasks.find((task) =>
        task.subtasks.some((subtask) =>
          ["learning", "needs_revision", "flagged"].includes(subtask.status),
        ),
      ) ?? initialTasks[0],
    [initialTasks],
  );
  const weakCount = initialTasks.reduce(
    (sum, task) =>
      sum +
      task.subtasks.filter((subtask) =>
        ["needs_revision", "flagged"].includes(subtask.status),
      ).length,
    0,
  );
  const sessionCount = initialTasks.reduce(
    (sum, task) =>
      sum + task.subtasks.reduce((inner, subtask) => inner + subtask.sessions.length, 0),
    0,
  );

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--revision)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-10rem] top-[-10rem] size-[32rem] rounded-full bg-revision/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-12rem] right-[-10rem] size-[34rem] rounded-full bg-ai/15 blur-[120px]" />

      <div className="relative space-y-4">
        <header className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <TaskPanel className="p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-revision">
              Task system
            </p>
            <h1 className="mt-3 max-w-4xl text-3xl font-semibold tracking-tight sm:text-5xl">
              Calm execution, linked to everything you know.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">
              Work from subtasks, not vague tasks. Every unit carries notes, sessions,
              concepts, and revision state.
            </p>
          </TaskPanel>

          <TaskPanel>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">
                  Current focus
                </p>
                <h2 className="mt-2 text-xl font-semibold">
                  {currentTask?.title ?? "No task selected"}
                </h2>
                <p className="mt-2 text-sm text-white/50">
                  {currentTask
                    ? `${currentTask.goalTitle} / ${currentTask.roadmapTitle}`
                    : "Create a roadmap task to begin."}
                </p>
              </div>
              <Target className="size-7 text-focus" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <MiniStat label="Tasks" value={String(initialTasks.length)} />
              <MiniStat label="Weak" value={String(weakCount)} />
              <MiniStat label="Sessions" value={String(sessionCount)} />
            </div>
          </TaskPanel>
        </header>

        <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
          <main className="space-y-4">
            {initialTasks.length === 0 ? (
              <TaskPanel className="grid min-h-[460px] place-items-center text-center">
                <div>
                  <BookOpen className="mx-auto size-12 text-revision" />
                  <h2 className="mt-4 text-2xl font-semibold">No tasks yet</h2>
                  <p className="mt-2 text-sm text-white/50">
                    Build a roadmap first, then Kairos will show your working units here.
                  </p>
                  <Button asChild className="mt-5" variant="ai">
                    <Link href="/goals">Open roadmaps</Link>
                  </Button>
                </div>
              </TaskPanel>
            ) : (
              initialTasks.map((task) => (
                <TaskGroup
                  expanded={Boolean(expanded[task.id])}
                  key={task.id}
                  onToggle={() =>
                    setExpanded((current) => ({ ...current, [task.id]: !current[task.id] }))
                  }
                  task={task}
                />
              ))
            )}
          </main>

          <aside className="space-y-4">
            <TaskPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-ai" />
                AI execution hint
              </div>
              <p className="text-sm leading-6 text-white/60">
                Start the weakest subtask first. If a task feels large, only open one
                subtask and capture the confusion in notes.
              </p>
            </TaskPanel>

            <TaskPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Brain className="size-4 text-challenge" />
                Revision state
              </div>
              <div className="space-y-2">
                {initialTasks
                  .flatMap((task) => task.subtasks)
                  .filter((subtask) => ["needs_revision", "flagged"].includes(subtask.status))
                  .slice(0, 6)
                  .map((subtask) => (
                    <div
                      className="rounded-2xl border border-challenge/20 bg-challenge/10 p-3"
                      key={subtask.id}
                    >
                      <p className="truncate text-sm font-medium">{subtask.title}</p>
                      <p className="mt-1 text-xs text-white/45">
                        {statusMeta[subtask.status].label}
                      </p>
                    </div>
                  ))}
                {weakCount === 0 ? (
                  <p className="text-sm text-white/45">No weak subtasks flagged yet.</p>
                ) : null}
              </div>
            </TaskPanel>
          </aside>
        </div>
      </div>
    </div>
  );
}

function TaskGroup({
  expanded,
  onToggle,
  task,
}: {
  expanded: boolean;
  onToggle: () => void;
  task: TaskWorkspaceData[number];
}) {
  const completed = task.subtasks.filter((subtask) => subtask.status === "mastered").length;

  return (
    <TaskPanel>
      <button
        className="flex w-full items-start justify-between gap-4 text-left"
        onClick={onToggle}
        type="button"
      >
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-white/35">
            {task.goalTitle} / {task.roadmapTitle}
          </p>
          <h2 className="mt-2 truncate text-xl font-semibold">{task.title}</h2>
          <p className="mt-2 text-sm text-white/50">
            {completed}/{task.subtasks.length} subtasks mastered / ~{task.estimatedMinutes}m
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={task.status} />
          {expanded ? <ChevronDown className="size-5 text-white/45" /> : <ChevronRight className="size-5 text-white/45" />}
        </div>
      </button>
      <Progress className="mt-4 h-2 bg-white/10" value={task.progress} />

      {expanded ? (
        <div className="mt-4 grid gap-3">
          {task.subtasks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-4 text-sm text-white/45">
              No subtasks yet. Add subtasks from the roadmap screen.
            </p>
          ) : (
            task.subtasks.map((subtask) => <SubtaskCard key={subtask.id} subtask={subtask} />)
          )}
        </div>
      ) : null}
    </TaskPanel>
  );
}

function SubtaskCard({ subtask }: { subtask: TaskWorkspaceData[number]["subtasks"][number] }) {
  const totalMinutes = Math.max(
    0,
    Math.round(subtask.sessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60),
  );

  return (
    <div className="rounded-[1.2rem] border border-white/10 bg-white/[0.03] p-4 transition hover:border-white/15 hover:bg-white/[0.05]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-medium">{subtask.title}</h3>
            <StatusBadge status={subtask.status} />
          </div>
          <p className="mt-2 text-sm text-white/45">
            Estimated {subtask.estimatedMinutes}m / studied {totalMinutes}m
          </p>
        </div>
        <Button asChild size="sm" variant="focus">
          <Link href={`/focus?subtaskId=${subtask.id}`}>
            <Play className="size-4" />
            Start session
          </Link>
        </Button>
      </div>
      <Progress className="mt-4 h-1.5 bg-white/10" value={subtask.progress} />

      <div className="mt-4 grid gap-2 md:grid-cols-3">
        <LinkedContext
          icon={<FileText className="size-4" />}
          label="Notes"
          value={String(subtask.notes.length)}
        />
        <LinkedContext
          icon={<Clock3 className="size-4" />}
          label="Sessions"
          value={String(subtask.sessions.length)}
        />
        <LinkedContext
          icon={<Network className="size-4" />}
          label="Concepts"
          value={String(subtask.concepts.length)}
        />
      </div>

      {subtask.concepts.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {subtask.concepts.slice(0, 5).map((concept) => (
            <span
              className="rounded-full border border-ai/20 bg-ai/10 px-2.5 py-1 text-xs text-ai"
              key={concept.id}
            >
              #{concept.tag}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TaskPanel({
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

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
      <p className="text-[10px] uppercase tracking-[0.18em] text-white/35">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: keyof typeof statusMeta }) {
  const meta = statusMeta[status];
  return (
    <span className={cn("rounded-full border px-2.5 py-1 text-xs", meta.className)}>
      {meta.label}
    </span>
  );
}

function LinkedContext({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/15 px-3 py-2">
      <span className="flex items-center gap-2 text-xs text-white/45">
        {icon}
        {label}
      </span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}
