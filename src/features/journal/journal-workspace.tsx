"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  CalendarCheck,
  CheckCircle2,
  Lightbulb,
  NotebookPen,
  Sparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import type { JournalDashboard } from "@/features/journal/service";

type JournalWorkspaceProps = {
  data: JournalDashboard;
};

type Insight = {
  summary?: string;
  avoidedSubjects?: string[];
  bestFocusHours?: string[];
  lowQualitySessions?: string[];
  strongestImprovementArea?: string;
  repeatedlyFlaggedConcept?: string;
  weeklyWins?: string[];
  nextAction?: string;
};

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

function dateInputValue(date: string | Date) {
  return new Date(date).toISOString().slice(0, 10);
}

function parseInsight(value: unknown): Insight | null {
  if (!value || typeof value !== "object") return null;
  return value as Insight;
}

const moodLabels = ["Low", "Foggy", "Okay", "Good", "Locked in"];

export function JournalWorkspace({ data }: JournalWorkspaceProps) {
  const [entry, setEntry] = useState(data.todayEntry);
  const [weeklyEntry, setWeeklyEntry] = useState(data.weeklyEntry);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const insight = useMemo(
    () => parseInsight(weeklyEntry?.aiInsight),
    [weeklyEntry?.aiInsight],
  );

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

  function saveDailyJournal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const response = (await api("/api/journal", {
        method: "POST",
        body: JSON.stringify({
          entryDate: new Date(String(form.get("entryDate"))).toISOString(),
          moodBefore: Number(form.get("moodBefore")) || null,
          moodAfter: Number(form.get("moodAfter")) || null,
          problem: form.get("problem") || null,
          solution: form.get("solution") || null,
          reflection: form.get("reflection") || null,
        }),
      })) as { entry: NonNullable<JournalDashboard["todayEntry"]> };
      setEntry(response.entry);
      setSavedAt(
        new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      );
    });
  }

  function generateInsight() {
    run(async () => {
      const response = (await api("/api/journal/weekly-insight", {
        method: "POST",
        body: JSON.stringify({ weekStart: new Date(data.weekStart).toISOString() }),
      })) as { entry: NonNullable<JournalDashboard["weeklyEntry"]> };
      setWeeklyEntry(response.entry);
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius)] border border-border bg-background-secondary p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-ai">Reflection</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Notice what changed.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          A calm daily check-in that connects mood, confusion, wins, and study behavior.
          The goal is not journaling for its own sake; it is keeping learning context
          alive.
        </p>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <Metric
          icon={NotebookPen}
          label="Reflections"
          value={String(data.dailyEntries.length)}
        />
        <Metric
          icon={CalendarCheck}
          label="Studied tasks"
          value={String(data.studiedTasks.length)}
        />
        <Metric
          icon={Lightbulb}
          label="Weekly wins"
          value={String(data.weeklyWins.length)}
        />
        <Metric
          icon={Brain}
          label="Best focus"
          value={data.reflectionSignals.bestFocusHours[0]?.split(" ")[0] ?? "--"}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <Card>
          <CardHeader>
            <CardTitle>Daily journal</CardTitle>
            <CardDescription>
              Capture the honest before/after. Kairos links today&apos;s studied tasks
              automatically.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-4" onSubmit={saveDailyJournal}>
              <input
                className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
                defaultValue={dateInputValue(entry?.entryDate ?? data.today)}
                name="entryDate"
                type="date"
              />
              <div className="grid gap-3 md:grid-cols-2">
                <MoodSelect
                  defaultValue={entry?.moodBefore ?? undefined}
                  label="Mood before study"
                  name="moodBefore"
                />
                <MoodSelect
                  defaultValue={entry?.moodAfter ?? undefined}
                  label="Mood after study"
                  name="moodAfter"
                />
              </div>
              <Textarea
                defaultValue={entry?.problem ?? ""}
                name="problem"
                placeholder="What problem, friction, or confusion showed up?"
              />
              <Textarea
                defaultValue={entry?.solution ?? ""}
                name="solution"
                placeholder="What helped, even slightly?"
              />
              <Textarea
                className="min-h-36"
                defaultValue={entry?.reflection ?? ""}
                name="reflection"
                placeholder="What did you learn about how you learn?"
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  {savedAt ? `Saved at ${savedAt}` : "Not saved in this session yet"}
                </p>
                <Button disabled={isPending} type="submit">
                  Save reflection
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Auto-linked study context</CardTitle>
              <CardDescription>
                Today&apos;s journal stays attached to the work.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.linkedToday.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Finish a focus session today and it will appear here.
                </p>
              ) : (
                data.linkedToday.map((item) => (
                  <div
                    className="rounded-[var(--radius)] border border-border p-3"
                    key={`${item.id}-${item.subtask}`}
                  >
                    <p className="text-sm font-medium text-foreground">{item.subtask}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {item.goal} / {item.title}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Weekly wins</CardTitle>
              <CardDescription>Small proof that the week moved.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {data.weeklyWins.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  Complete sessions, rate understanding, or pass challenges to create
                  wins.
                </p>
              ) : (
                data.weeklyWins.map((win) => (
                  <p className="flex items-start gap-2 text-sm text-muted-foreground" key={win}>
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-focus" />
                    {win}
                  </p>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Reflection signals</CardTitle>
            <CardDescription>
              Useful patterns before the AI says anything.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            <Signal
              label="Avoided subjects"
              values={data.reflectionSignals.avoidedSubjects}
            />
            <Signal
              label="Best focus hours"
              values={data.reflectionSignals.bestFocusHours}
            />
            <Signal
              label="Low-quality sessions"
              values={data.reflectionSignals.lowQualitySessions}
            />
            <Signal
              label="Strongest improvement"
              values={[data.reflectionSignals.strongestImprovementArea]}
            />
            <Signal
              label="Repeatedly flagged"
              values={[data.reflectionSignals.repeatedlyFlaggedConcept]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-ai" />
              AI weekly insight
            </CardTitle>
            <CardDescription>
              A concise weekly reflection from sessions, ratings, flags, and journal
              notes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {insight ? (
              <motion.div
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
                initial={{ opacity: 0, y: 8 }}
              >
                <p className="text-sm leading-6 text-muted-foreground">{insight.summary}</p>
                <Signal
                  label="Next action"
                  values={[insight.nextAction ?? "Study one weak area tomorrow"]}
                />
                <Signal label="AI wins" values={insight.weeklyWins ?? []} />
              </motion.div>
            ) : (
              <p className="text-sm leading-6 text-muted-foreground">
                Generate this after at least one reflection or focus session. If AI is
                unavailable, the reflection signals on the left still keep the system
                useful.
              </p>
            )}
            <Button disabled={isPending} onClick={generateInsight} type="button">
              Generate weekly insight
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MoodSelect({
  defaultValue,
  label,
  name,
}: {
  defaultValue?: number;
  label: string;
  name: string;
}) {
  return (
    <label className="space-y-2">
      <span className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
      <select
        className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
        defaultValue={defaultValue ?? ""}
        name={name}
      >
        <option value="">Skip</option>
        {moodLabels.map((mood, index) => (
          <option key={mood} value={index + 1}>
            {index + 1} - {mood}
          </option>
        ))}
      </select>
    </label>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof NotebookPen;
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

function Signal({ label, values }: { label: string; values: string[] }) {
  return (
    <div className="rounded-[var(--radius)] border border-border p-3">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </p>
      <div className="mt-3 space-y-2">
        {values.length === 0 ? (
          <p className="text-sm text-subtle-foreground">No signal yet</p>
        ) : (
          values.map((value) => (
            <p className="text-sm text-muted-foreground" key={value}>
              {value}
            </p>
          ))
        )}
      </div>
    </div>
  );
}
