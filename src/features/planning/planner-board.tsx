"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { CalendarDays, Clock3, Flame, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type TaskItem = {
  id: string;
  title: string;
  progress: number;
  status: string;
  roadmap: { title: string; goal: { title: string } };
};

type StudyBlock = {
  id: string;
  taskId: string | null;
  title: string;
  scheduledDate: string | Date;
  startMinutes: number;
  durationMinutes: number;
  status: string;
};

type PlannerBoardProps = {
  data: {
    weekStart: string | Date;
    tasks: TaskItem[];
    blocks: StudyBlock[];
    milestones: Array<{
      id: string;
      title: string;
      type: string;
      dueDate: string | Date;
      examMode: boolean;
      goal: { title: string } | null;
    }>;
    dueFlashcards: Array<{
      id: string;
      nextReviewAt: string | Date;
      subtask: { title: string };
    }>;
    challengeReady: Array<{ id: string; subtask: { title: string } }>;
    goals: Array<{ id: string; title: string }>;
    todayPlan: {
      plannedMinutesToday: number;
      suggestedMinutes: number;
      dueReviewCount: number;
      challengeCount: number;
      urgentTasks: TaskItem[];
    };
  };
};

const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Request failed");
  }
  return response.json();
}

function dateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function minutesLabel(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function PlannerBoard({ data }: PlannerBoardProps) {
  const [tasks] = useState(data.tasks);
  const [blocks, setBlocks] = useState(data.blocks);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const days = useMemo(() => {
    const weekStart = new Date(data.weekStart);
    return dayLabels.map((label, index) => {
      const date = new Date(weekStart);
      date.setDate(date.getDate() + index);
      return { label, date, key: dateKey(date) };
    });
  }, [data.weekStart]);

  function run(operation: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await operation();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  function createBlock(taskId: string, day: Date, startMinutes = 540) {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    run(async () => {
      const response = (await api("/api/planning/blocks", {
        method: "POST",
        body: JSON.stringify({
          taskId,
          title: task.title,
          scheduledDate: day.toISOString(),
          startMinutes,
          durationMinutes: 60,
        }),
      })) as { block: StudyBlock };
      setBlocks((current) => [...current, response.block]);
    });
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>, day: Date) {
    event.preventDefault();
    const taskId = event.dataTransfer.getData("task/id");
    if (taskId) createBlock(taskId, day);
  }

  function createMilestone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    event.currentTarget.reset();
    run(async () => {
      await api("/api/planning/milestones", {
        method: "POST",
        body: JSON.stringify({
          goalId: form.get("goalId") || null,
          title: form.get("title"),
          type: form.get("type"),
          dueDate: new Date(String(form.get("dueDate"))).toISOString(),
          examMode: form.get("examMode") === "on",
        }),
      });
      window.location.reload();
    });
  }

  const today = dateKey(new Date());
  const todayBlocks = blocks.filter(
    (block) => dateKey(new Date(block.scheduledDate)) === today,
  );

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius)] border border-border bg-background-secondary p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-ai">
          Study planner
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          What should I study today?
        </h1>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <Metric
          icon={Clock3}
          label="Planned today"
          value={`${data.todayPlan.plannedMinutesToday}m`}
        />
        <Metric
          icon={Target}
          label="Suggested load"
          value={`${data.todayPlan.suggestedMinutes}m`}
        />
        <Metric
          icon={CalendarDays}
          label="Reviews due"
          value={String(data.todayPlan.dueReviewCount)}
        />
        <Metric
          icon={Flame}
          label="Challenges ready"
          value={String(data.todayPlan.challengeCount)}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Today</CardTitle>
          <CardDescription>
            Keep it simple. Pick the next meaningful block.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 md:grid-cols-2">
          {todayBlocks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing planned yet. Drag an urgent task into today.
            </p>
          ) : (
            todayBlocks.map((block) => (
              <div
                className="rounded-[var(--radius)] border border-border p-3"
                key={block.id}
              >
                <p className="font-medium text-foreground">{block.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {minutesLabel(block.startMinutes)} · {block.durationMinutes} min
                </p>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[300px_1fr]">
        <aside className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Tasks to plan</CardTitle>
              <CardDescription>Drag a task into a study block.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {tasks.slice(0, 12).map((task) => (
                <div
                  className="cursor-grab rounded-[var(--radius)] border border-border p-3 active:cursor-grabbing"
                  draggable
                  key={task.id}
                  onDragStart={(event) => event.dataTransfer.setData("task/id", task.id)}
                >
                  <p className="text-sm font-medium text-foreground">{task.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {task.roadmap.goal.title} / {task.roadmap.title}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Milestone</CardTitle>
              <CardDescription>Exam/deadline mode adjusts study load.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-3" onSubmit={createMilestone}>
                <Input name="title" placeholder="Midterm exam" required />
                <Input name="dueDate" required type="date" />
                <select
                  className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
                  name="goalId"
                >
                  <option value="">No goal</option>
                  {data.goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title}
                    </option>
                  ))}
                </select>
                <select
                  className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
                  name="type"
                  defaultValue="milestone"
                >
                  <option value="milestone">Milestone</option>
                  <option value="exam">Exam</option>
                  <option value="deadline">Deadline</option>
                </select>
                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                  <input name="examMode" type="checkbox" />
                  Exam/deadline mode
                </label>
                <Button className="w-full" disabled={isPending} type="submit">
                  Add milestone
                </Button>
              </form>
            </CardContent>
          </Card>
        </aside>

        <section className="grid gap-3 md:grid-cols-7">
          {days.map((day) => {
            const dayBlocks = blocks.filter(
              (block) => dateKey(new Date(block.scheduledDate)) === day.key,
            );
            const dueReviews = data.dueFlashcards.filter(
              (card) => dateKey(new Date(card.nextReviewAt)) === day.key,
            );
            const milestones = data.milestones.filter(
              (item) => dateKey(new Date(item.dueDate)) === day.key,
            );
            return (
              <div
                className="min-h-72 rounded-[var(--radius)] border border-border bg-card p-3"
                key={day.key}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => handleDrop(event, day.date)}
              >
                <div className="mb-3">
                  <p className="font-medium text-foreground">{day.label}</p>
                  <p className="text-xs text-muted-foreground">{day.key}</p>
                </div>
                <div className="space-y-2">
                  {dayBlocks.map((block) => (
                    <div
                      className="rounded-[var(--radius)] bg-ai/10 p-2"
                      key={block.id}
                    >
                      <p className="text-xs font-medium text-foreground">{block.title}</p>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        {minutesLabel(block.startMinutes)}
                      </p>
                    </div>
                  ))}
                  {dueReviews.map((card) => (
                    <div
                      className="rounded-[var(--radius)] border border-revision/20 p-2"
                      key={card.id}
                    >
                      <p className="text-xs text-revision">Review: {card.subtask.title}</p>
                    </div>
                  ))}
                  {milestones.map((item) => (
                    <div
                      className="rounded-[var(--radius)] border border-destructive/20 p-2"
                      key={item.id}
                    >
                      <p className="text-xs text-destructive">{item.title}</p>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Optional Google Calendar</CardTitle>
          <CardDescription>
            Integration-ready placeholder. Add OAuth scope and event sync when users ask
            for it.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Clock3;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Icon className="size-4 text-ai" />
          {label}
        </CardTitle>
        <CardDescription className="text-2xl font-semibold text-foreground">
          {value}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
