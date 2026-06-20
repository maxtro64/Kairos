"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Flag,
  Lock,
  Plus,
  Route,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { GoalTree, HierarchyStatus } from "@/features/roadmap/types";
import { learningStatuses } from "@/features/roadmap/types";
import { LearningTree } from "./learning-tree";

type HierarchyBoardProps = {
  initialGoals: GoalTree[];
};

const statusLabels: Record<HierarchyStatus, string> = {
  not_started: "Not started",
  learning: "Learning",
  needs_revision: "Needs revision",
  challenged: "Challenged",
  mastered: "Mastered",
  flagged: "Flagged",
};

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Request failed");
  }

  return response.json();
}

export function HierarchyBoard({ initialGoals }: HierarchyBoardProps) {
  const [goals, setGoals] = useState(initialGoals);
  const [selectedGoalId, setSelectedGoalId] = useState(initialGoals[0]?.id ?? "");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [viewMode, setViewMode] = useState<"tree" | "list">("tree");

  const selectedGoal = useMemo(
    () => goals.find((goal) => goal.id === selectedGoalId) ?? goals[0],
    [goals, selectedGoalId],
  );

  const totalTasks = selectedGoal?.roadmaps.reduce((sum, roadmap) => sum + roadmap.tasks.length, 0) ?? 0;
  const weakAreas =
    selectedGoal?.roadmaps.flatMap((roadmap) =>
      roadmap.tasks.flatMap((task) =>
        task.subtasks.filter((subtask) => ["needs_revision", "flagged"].includes(subtask.status)),
      ),
    ) ?? [];

  async function refresh() {
    const data = (await api("/api/goals")) as { goals: GoalTree[] };
    setGoals(data.goals);
    setSelectedGoalId((current) => current || data.goals[0]?.id || "");
  }

  function run(operation: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await operation();
        await refresh();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  function toggle(id: string) {
    setExpanded((current) => ({ ...current, [id]: !current[id] }));
  }

  function createGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "");
    const subjects = String(form.get("subjects") ?? "")
      .split(",")
      .map((subject) => subject.trim())
      .filter(Boolean);
    event.currentTarget.reset();
    run(() =>
      api("/api/goals", { method: "POST", body: JSON.stringify({ title, subjects }) }),
    );
  }

  function createChild(path: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "");
    event.currentTarget.reset();
    run(() => api(path, { method: "POST", body: JSON.stringify({ title }) }));
  }

  function updateStatus(path: string, status: HierarchyStatus) {
    run(() => api(path, { method: "PATCH", body: JSON.stringify({ status }) }));
  }

  function remove(path: string) {
    run(() => api(path, { method: "DELETE" }));
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-10rem] top-[-10rem] size-[32rem] rounded-full bg-ai/20 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-revision/15 blur-[130px]" />

      <div className="relative space-y-4">
        <header className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <RoadmapPanel className="p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-ai">Guided progression</p>
            <h1 className="mt-3 max-w-4xl text-3xl font-semibold tracking-tight sm:text-5xl">
              Roadmaps should feel like a path, not a checklist.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-white/55">
              Follow the active node, clear weak areas, unlock future stages, and let
              progress bubble up from subtasks into mastery.
            </p>
          </RoadmapPanel>

          <RoadmapPanel>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">
                  Estimated mastery
                </p>
                <h2 className="mt-2 text-2xl font-semibold">
                  {selectedGoal ? `${Math.max(7, totalTasks * 3)} days` : "Not started"}
                </h2>
                <p className="mt-2 text-sm text-white/50">
                  Based on current stages, weak areas, and daily consistency.
                </p>
              </div>
              <Target className="size-7 text-focus" />
            </div>
            <div className="mt-5 grid grid-cols-3 gap-2">
              <MiniStat label="Progress" value={`${selectedGoal?.progress ?? 0}%`} />
              <MiniStat label="Stages" value={String(selectedGoal?.roadmaps.length ?? 0)} />
              <MiniStat label="Weak" value={String(weakAreas.length)} />
            </div>
          </RoadmapPanel>
        </header>

        {error ? (
          <p className="rounded-2xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="grid gap-4 xl:grid-cols-[340px_1fr_320px]">
          <aside className="space-y-4">
            <RoadmapPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Plus className="size-4 text-ai" />
                Create goal
              </div>
              <form className="space-y-3" onSubmit={createGoal}>
                <Input
                  className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                  name="title"
                  placeholder="Master calculus fundamentals"
                  required
                />
                <Input
                  className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                  name="subjects"
                  placeholder="Math, Calculus"
                />
                <Button className="w-full" disabled={isPending} type="submit" variant="ai">
                  <Plus className="size-4" />
                  Add goal
                </Button>
              </form>
            </RoadmapPanel>

            <RoadmapPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Route className="size-4 text-revision" />
                Active goals
              </div>
              <div className="space-y-2">
                {goals.length === 0 ? (
                  <p className="text-sm text-white/45">Create your first learning goal.</p>
                ) : (
                  goals.map((goal) => (
                    <button
                      className={cn(
                        "w-full rounded-2xl border p-3 text-left transition hover:bg-white/[0.06]",
                        selectedGoal?.id === goal.id
                          ? "border-ai/30 bg-ai/10"
                          : "border-white/10 bg-white/[0.03]",
                      )}
                      key={goal.id}
                      onClick={() => setSelectedGoalId(goal.id)}
                      type="button"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="truncate text-sm font-medium">{goal.title}</h2>
                        <span className="text-xs text-white/45">{goal.progress}%</span>
                      </div>
                      <Progress className="mt-3 h-1.5 bg-white/10" value={goal.progress} />
                      <p className="mt-2 text-xs text-white/40">
                        {goal.roadmaps.length} stage{goal.roadmaps.length === 1 ? "" : "s"}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </RoadmapPanel>
          </aside>

          <main className="min-h-[650px]">
            <RoadmapPanel className="h-full">
              {!selectedGoal ? (
                <div className="grid min-h-[560px] place-items-center text-center">
                  <div>
                    <Route className="mx-auto size-12 text-ai" />
                    <h2 className="mt-4 text-2xl font-semibold">No roadmap yet</h2>
                    <p className="mt-2 text-sm text-white/50">
                      Create a goal to unlock the progression path.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-col gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-[10px] uppercase tracking-[0.22em] text-white/35">
                        Active roadmap
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold">{selectedGoal.title}</h2>
                      <div className="mt-3 flex gap-2">
                        <Button
                          size="sm"
                          variant={viewMode === "tree" ? "ai" : "secondary"}
                          onClick={() => setViewMode("tree")}
                          className="h-8 text-xs rounded-lg"
                        >
                          Tree View
                        </Button>
                        <Button
                          size="sm"
                          variant={viewMode === "list" ? "ai" : "secondary"}
                          onClick={() => setViewMode("list")}
                          className="h-8 text-xs rounded-lg"
                        >
                          List View
                        </Button>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => remove(`/api/goals/${selectedGoal.id}`)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>

                  {viewMode === "tree" ? (
                    <div className="mt-6">
                      <LearningTree />
                    </div>
                  ) : (
                    <>
                      <form
                        className="mt-4 flex flex-col gap-2 sm:flex-row"
                        onSubmit={(event) =>
                          createChild(`/api/goals/${selectedGoal.id}/roadmaps`, event)
                        }
                      >
                        <Input
                          className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                          name="title"
                          placeholder="Add stage, e.g. Foundations"
                          required
                        />
                        <Button disabled={isPending} type="submit" variant="secondary">
                          <Plus className="size-4" />
                          Stage
                        </Button>
                      </form>

                      <div className="relative mt-7 space-y-5">
                        <div className="absolute bottom-10 left-5 top-8 w-px bg-gradient-to-b from-ai via-revision to-transparent" />
                        {selectedGoal.roadmaps.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.03] p-6 text-sm text-white/45">
                            No stages yet. Add one to start decomposing this goal.
                          </div>
                        ) : (
                          selectedGoal.roadmaps.map((roadmap, index) => (
                            <RoadmapStage
                              expanded={expanded}
                              index={index}
                              isCurrent={index === 0 && roadmap.progress < 100}
                              key={roadmap.id}
                              onCreateChild={createChild}
                              onDelete={remove}
                              onStatus={updateStatus}
                              onToggle={toggle}
                              roadmap={roadmap}
                              totalStages={selectedGoal.roadmaps.length}
                            />
                          ))
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </RoadmapPanel>
          </main>

          <aside className="space-y-4">
            <RoadmapPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Sparkles className="size-4 text-ai" />
                AI roadmap suggestion
              </div>
              <p className="text-sm leading-6 text-white/60">
                Focus next on the first weak subtask before adding more stages. Kairos
                should grow depth before breadth.
              </p>
              <div className="mt-4 rounded-2xl border border-ai/20 bg-ai/10 p-3 text-xs leading-5 text-white/65">
                Suggested next node: “explain the idea without formulas.”
              </div>
            </RoadmapPanel>

            <RoadmapPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <AlertTriangle className="size-4 text-challenge" />
                Weak-area indicators
              </div>
              <div className="space-y-2">
                {weakAreas.length === 0 ? (
                  <p className="text-sm text-white/45">No weak areas flagged yet.</p>
                ) : (
                  weakAreas.slice(0, 5).map((item) => (
                    <div className="rounded-2xl border border-challenge/20 bg-challenge/10 p-3" key={item.id}>
                      <p className="truncate text-sm font-medium">{item.title}</p>
                      <p className="mt-1 text-xs text-white/45">{statusLabels[item.status]}</p>
                    </div>
                  ))
                )}
              </div>
            </RoadmapPanel>

            <RoadmapPanel>
              <div className="mb-3 flex items-center gap-2 text-sm font-medium">
                <Flag className="size-4 text-focus" />
                Completion states
              </div>
              <div className="space-y-3">
                <Legend color="bg-ai" label="Current focus" />
                <Legend color="bg-focus" label="Completed" />
                <Legend color="bg-challenge" label="Needs revision" />
                <Legend color="bg-white/25" label="Locked future stage" />
              </div>
            </RoadmapPanel>
          </aside>
        </div>
      </div>
    </div>
  );
}

type RoadmapStageProps = {
  roadmap: GoalTree["roadmaps"][number];
  index: number;
  totalStages: number;
  isCurrent: boolean;
  expanded: Record<string, boolean>;
  onToggle: (id: string) => void;
  onStatus: (path: string, status: HierarchyStatus) => void;
  onDelete: (path: string) => void;
  onCreateChild: (path: string, event: FormEvent<HTMLFormElement>) => void;
};

function RoadmapStage({
  expanded,
  index,
  isCurrent,
  onCreateChild,
  onDelete,
  onStatus,
  onToggle,
  roadmap,
}: RoadmapStageProps) {
  const locked = index > 0 && roadmap.progress === 0;

  return (
    <div className="relative pl-14">
      <button
        className={cn(
          "absolute left-0 top-3 grid size-10 place-items-center rounded-full border text-sm font-semibold shadow-[0_0_32px_rgba(168,85,247,0.28)]",
          isCurrent
            ? "border-ai bg-ai text-ai-foreground"
            : roadmap.progress >= 100
              ? "border-focus bg-focus text-focus-foreground"
              : locked
                ? "border-white/10 bg-white/[0.05] text-white/35"
                : "border-revision/30 bg-revision/10 text-revision",
        )}
        onClick={() => onToggle(roadmap.id)}
        type="button"
      >
        {locked ? <Lock className="size-4" /> : roadmap.progress >= 100 ? <CheckCircle2 className="size-4" /> : index + 1}
      </button>

      <div
        className={cn(
          "rounded-[1.35rem] border p-4 transition hover:bg-card-hover",
          isCurrent ? "border-ai/30 bg-ai/10" : "border-border bg-card/60",
        )}
      >
        <NodeHeader
          expanded={expanded[roadmap.id]}
          level="stage"
          onDelete={() => onDelete(`/api/roadmaps/${roadmap.id}`)}
          onStatus={(status) => onStatus(`/api/roadmaps/${roadmap.id}`, status)}
          onToggle={() => onToggle(roadmap.id)}
          progress={roadmap.progress}
          status={roadmap.status}
          title={roadmap.title}
        />

        {expanded[roadmap.id] ? (
          <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
            <form
              className="flex flex-col gap-2 sm:flex-row"
              onSubmit={(event) => onCreateChild(`/api/roadmaps/${roadmap.id}/tasks`, event)}
            >
              <Input
                className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                name="title"
                placeholder="Add task"
                required
              />
              <Button size="sm" type="submit" variant="secondary">
                <Plus className="size-4" />
                Task
              </Button>
            </form>
            {roadmap.tasks.map((task) => (
              <div className="rounded-2xl border border-white/10 bg-black/15 p-3" key={task.id}>
                <NodeHeader
                  expanded={expanded[task.id]}
                  level="task"
                  onDelete={() => onDelete(`/api/tasks/${task.id}`)}
                  onStatus={(status) => onStatus(`/api/tasks/${task.id}`, status)}
                  onToggle={() => onToggle(task.id)}
                  progress={task.progress}
                  status={task.status}
                  title={task.title}
                />
                {expanded[task.id] ? (
                  <div className="mt-3 space-y-2 border-t border-white/10 pt-3">
                    <form
                      className="flex flex-col gap-2 sm:flex-row"
                      onSubmit={(event) => onCreateChild(`/api/tasks/${task.id}/subtasks`, event)}
                    >
                      <Input
                        className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                        name="title"
                        placeholder="Add subtask"
                        required
                      />
                      <Button size="sm" type="submit" variant="secondary">
                        <Plus className="size-4" />
                        Subtask
                      </Button>
                    </form>
                    {task.subtasks.map((subtask) => (
                      <NodeHeader
                        key={subtask.id}
                        level="subtask"
                        onDelete={() => onDelete(`/api/subtasks/${subtask.id}`)}
                        onStatus={(status) => onStatus(`/api/subtasks/${subtask.id}`, status)}
                        progress={subtask.progress}
                        status={subtask.status}
                        title={subtask.title}
                      />
                    ))}
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

type NodeHeaderProps = {
  title: string;
  level: "stage" | "task" | "subtask";
  status: HierarchyStatus;
  progress: number;
  expanded?: boolean;
  onToggle?: () => void;
  onStatus: (status: HierarchyStatus) => void;
  onDelete: () => void;
};

function NodeHeader({
  expanded,
  level,
  onDelete,
  onStatus,
  onToggle,
  progress,
  status,
  title,
}: NodeHeaderProps) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button
          className="flex min-w-0 items-center gap-2 text-left"
          disabled={!onToggle}
          onClick={onToggle}
          type="button"
        >
          {onToggle ? (
            expanded ? (
              <ChevronDown className="size-4 text-white/45" />
            ) : (
              <ChevronRight className="size-4 text-white/45" />
            )
          ) : (
            <span className="size-4" />
          )}
          <span className="min-w-0 truncate text-sm font-medium text-white">{title}</span>
        </button>
        <div className="flex items-center gap-2">
          <span className={cn("rounded-full border px-2 py-1 text-xs", statusTone(status))}>
            {level}
          </span>
          <select
            className="h-8 rounded-xl border border-white/10 bg-white/[0.04] px-2 text-xs text-white"
            onChange={(event) => onStatus(event.target.value as HierarchyStatus)}
            value={status}
          >
            {learningStatuses.map((item) => (
              <option key={item} value={item}>
                {statusLabels[item]}
              </option>
            ))}
          </select>
          <Button onClick={onDelete} size="icon" type="button" variant="ghost">
            <Trash2 className="size-4" />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-[1fr_auto] items-center gap-3">
        <Progress className="h-1.5 bg-white/10" value={progress} />
        <span className="text-xs text-white/45">{progress}%</span>
      </div>
    </div>
  );
}

function RoadmapPanel({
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

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-white/55">
      <span className={cn("size-2.5 rounded-full", color)} />
      {label}
    </div>
  );
}

function statusTone(status: HierarchyStatus) {
  if (status === "mastered") return "border-focus/25 bg-focus/10 text-focus";
  if (status === "needs_revision" || status === "flagged") {
    return "border-challenge/25 bg-challenge/10 text-challenge";
  }
  if (status === "challenged") return "border-ai/25 bg-ai/10 text-ai";
  if (status === "learning") return "border-revision/25 bg-revision/10 text-revision";
  return "border-white/10 bg-white/[0.04] text-white/45";
}
