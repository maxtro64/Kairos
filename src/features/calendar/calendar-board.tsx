"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CalendarEventKind } from "@/features/calendar/service";
import { cn } from "@/lib/utils";

type CalendarEvent = {
  id: string;
  sourceId: string;
  type: CalendarEventKind;
  title: string;
  date: string | Date;
  endDate?: string | Date | null;
  description?: string | null;
  href?: string;
  editable: boolean;
  color: "focus" | "revision" | "challenge" | "ai" | "warning" | "muted";
  meta?: Record<string, unknown>;
};

export type CalendarData = {
  monthStart: string | Date;
  rangeStart: string | Date;
  rangeEnd: string | Date;
  todayMission: {
    isEmpty: boolean;
    progress: number;
    estimatedMinutes: number;
    steps: Array<{ id: string; title: string; label: string; completed: boolean }>;
  } | null;
  events: CalendarEvent[];
  legend: Array<{ type: CalendarEventKind; label: string; color: CalendarEvent["color"] }>;
};

const typeLabels: Record<CalendarEventKind, string> = {
  study_block: "Study block",
  milestone: "Milestone",
  exam: "Exam",
  deadline: "Deadline",
  focus_session: "Focus session",
  revision_due: "Revision due",
  challenge_ready: "Challenge ready",
  mission_history: "Mission history",
};

function dateKey(date: Date | string) {
  return new Date(date).toISOString().slice(0, 10);
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date: Date, months: number) {
  return new Date(date.getFullYear(), date.getMonth() + months, 1);
}

function calendarDays(monthStartValue: string | Date) {
  const monthStart = startOfMonth(new Date(monthStartValue));
  const firstDay = monthStart.getDay();
  const offset = firstDay === 0 ? 6 : firstDay - 1;
  const gridStart = new Date(monthStart);
  gridStart.setDate(gridStart.getDate() - offset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });
}

function colorClass(color: CalendarEvent["color"]) {
  return {
    ai: "bg-ai text-ai border-ai/30",
    challenge: "bg-challenge text-challenge border-challenge/30",
    focus: "bg-focus text-focus border-focus/30",
    muted: "bg-secondary text-muted-foreground border-border",
    revision: "bg-revision text-revision border-revision/30",
    warning: "bg-warning text-warning border-warning/30",
  }[color];
}

function dotClass(color: CalendarEvent["color"]) {
  return colorClass(color).split(" ")[0];
}

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Request failed");
  }
  return response.json() as Promise<T>;
}

export function CalendarBoard({ data }: { data: CalendarData }) {
  const [calendar, setCalendar] = useState(data);
  const [selectedDate, setSelectedDate] = useState(dateKey(new Date()));
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const monthStart = new Date(calendar.monthStart);
  const days = useMemo(() => calendarDays(calendar.monthStart), [calendar.monthStart]);
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const event of calendar.events) {
      const key = dateKey(event.date);
      map.set(key, [...(map.get(key) ?? []), event]);
    }
    return map;
  }, [calendar.events]);
  const selectedEvents = eventsByDate.get(selectedDate) ?? [];

  function refresh(month = monthKey(monthStart)) {
    setError(null);
    startTransition(async () => {
      try {
        const next = await api<CalendarData>(`/api/calendar?month=${month}`);
        setCalendar(next);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Calendar failed to refresh");
      }
    });
  }

  function changeMonth(delta: number) {
    refresh(monthKey(addMonths(monthStart, delta)));
  }

  function createEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const date = String(form.get("date") || selectedDate);
    const time = String(form.get("time") || "09:00");
    const [hours, minutes] = time.split(":").map(Number);
    const scheduledAt = new Date(`${date}T${time}:00`);
    const type = String(form.get("type") || "study_block");
    const title = String(form.get("title") || "");
    const durationMinutes = Number(form.get("durationMinutes") || 60);

    setError(null);
    startTransition(async () => {
      try {
        await api("/api/calendar/event", {
          method: "POST",
          body: JSON.stringify({
            type,
            title,
            date: scheduledAt.toISOString(),
            startMinutes: hours * 60 + minutes,
            durationMinutes,
            examMode: type === "exam" || type === "deadline",
          }),
        });
        setModalOpen(false);
        refresh(monthKey(monthStart));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not add event");
      }
    });
  }

  function deleteEvent(eventId: string) {
    setError(null);
    startTransition(async () => {
      try {
        await api(`/api/calendar/event/${encodeURIComponent(eventId)}`, {
          method: "DELETE",
        });
        refresh(monthKey(monthStart));
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Could not delete event");
      }
    });
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--revision)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-14rem] top-[-12rem] size-[34rem] rounded-full bg-revision/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-ai/12 blur-[130px]" />

      <div className="relative space-y-5">
        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Panel className="p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-revision">
              Calendar
            </p>
            <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h1 className="max-w-4xl text-3xl font-semibold tracking-tight sm:text-5xl">
                  Today, revision, challenges, and proof in one view.
                </h1>
                <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
                  Calendar events come from real focus sessions, due revisions, ready
                  challenges, milestones, and mission activity.
                </p>
              </div>
              <Button onClick={() => setModalOpen(true)} variant="ai">
                <Plus className="size-4" />
                Add event
              </Button>
            </div>
            {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
          </Panel>

          <Panel>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-subtle-foreground">
                  Mission pulse
                </p>
                <h2 className="mt-2 text-4xl font-semibold text-focus">
                  {calendar.todayMission?.progress ?? 0}%
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {calendar.todayMission?.estimatedMinutes ?? 0} min estimated today
                </p>
              </div>
              <Flame className="size-8 text-focus" />
            </div>
          </Panel>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <Panel>
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.2em] text-subtle-foreground">
                  Monthly view
                </p>
                <h2 className="mt-1 text-2xl font-semibold">
                  {new Intl.DateTimeFormat(undefined, {
                    month: "long",
                    year: "numeric",
                  }).format(monthStart)}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <IconButton ariaLabel="Previous month" onClick={() => changeMonth(-1)}>
                  <ChevronLeft className="size-4" />
                </IconButton>
                <IconButton ariaLabel="Refresh calendar" onClick={() => refresh()}>
                  <RefreshCw className={cn("size-4", isPending && "animate-spin")} />
                </IconButton>
                <IconButton ariaLabel="Next month" onClick={() => changeMonth(1)}>
                  <ChevronRight className="size-4" />
                </IconButton>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-[10px] uppercase tracking-[0.18em] text-subtle-foreground">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <span key={day}>{day}</span>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-7">
              {days.map((day) => {
                const key = dateKey(day);
                const dayEvents = eventsByDate.get(key) ?? [];
                const isSelected = selectedDate === key;
                const inMonth = day.getMonth() === monthStart.getMonth();
                return (
                  <button
                    className={cn(
                      "min-h-28 rounded-2xl border p-3 text-left transition",
                      isSelected
                        ? "border-ai/45 bg-ai/10"
                        : "border-border bg-card/60 hover:border-ai/25 hover:bg-card-hover",
                      !inMonth && "opacity-45",
                    )}
                    key={key}
                    onClick={() => setSelectedDate(key)}
                    type="button"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold">{day.getDate()}</span>
                      {dayEvents.length ? (
                        <span className="text-[10px] text-muted-foreground">{dayEvents.length}</span>
                      ) : null}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {dayEvents.slice(0, 6).map((item) => (
                        <span
                          className={cn("size-2 rounded-full", dotClass(item.color))}
                          key={item.id}
                          title={item.title}
                        />
                      ))}
                    </div>
                    <div className="mt-3 hidden space-y-1 lg:block">
                      {dayEvents.slice(0, 2).map((item) => (
                        <p className="truncate text-[11px] text-muted-foreground" key={item.id}>
                          {item.title}
                        </p>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </Panel>

          <div className="space-y-4">
            <Panel>
              <div className="flex items-center gap-2 text-sm font-medium">
                <CalendarDays className="size-4 text-revision" />
                Event legend
              </div>
              <div className="mt-4 grid gap-2">
                {calendar.legend.map((item) => (
                  <div
                    className="flex items-center justify-between rounded-2xl border border-border bg-card/60 px-3 py-2 text-xs"
                    key={item.type}
                  >
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <span className={cn("size-2 rounded-full", dotClass(item.color))} />
                      {item.label}
                    </span>
                    <span className="text-subtle-foreground">
                      {calendar.events.filter((event) => event.type === item.type).length}
                    </span>
                  </div>
                ))}
              </div>
            </Panel>

            <Panel>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] text-subtle-foreground">
                    Daily agenda
                  </p>
                  <h3 className="mt-1 text-xl font-semibold">{selectedDate}</h3>
                </div>
                <Button onClick={() => setModalOpen(true)} size="sm" variant="secondary">
                  <Plus className="size-4" />
                  Add
                </Button>
              </div>
              <div className="mt-4 space-y-3">
                {selectedEvents.length ? (
                  selectedEvents.map((event) => (
                    <AgendaItem
                      event={event}
                      key={event.id}
                      onDelete={() => deleteEvent(event.id)}
                    />
                  ))
                ) : (
                  <p className="rounded-2xl border border-border bg-card/60 p-4 text-sm text-muted-foreground">
                    No events on this date. A quiet day can still become a strong one.
                  </p>
                )}
              </div>
            </Panel>
          </div>
        </section>
      </div>

      {modalOpen ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
          <form
            className="w-full max-w-lg rounded-[1.35rem] border border-border bg-popover p-5 text-popover-foreground shadow-[var(--shadow-glow)]"
            onSubmit={createEvent}
          >
            <div className="mb-4">
              <p className="text-[10px] uppercase tracking-[0.22em] text-ai">Add event</p>
              <h2 className="mt-2 text-2xl font-semibold">Plan a meaningful block</h2>
            </div>
            <div className="space-y-3">
              <Input name="title" placeholder="Linear algebra revision" required />
              <select
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ai/50 focus:ring-2 focus:ring-ai/20"
                defaultValue="study_block"
                name="type"
              >
                <option value="study_block">Study block</option>
                <option value="milestone">Milestone</option>
                <option value="exam">Exam</option>
                <option value="deadline">Deadline</option>
              </select>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input defaultValue={selectedDate} name="date" required type="date" />
                <Input defaultValue="09:00" name="time" required type="time" />
              </div>
              <Input
                defaultValue={60}
                max={360}
                min={15}
                name="durationMinutes"
                required
                type="number"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button onClick={() => setModalOpen(false)} type="button" variant="ghost">
                Cancel
              </Button>
              <Button disabled={isPending} type="submit" variant="ai">
                Add event
              </Button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}

function AgendaItem({
  event,
  onDelete,
}: {
  event: CalendarEvent;
  onDelete: () => void;
}) {
  const eventDate = new Date(event.date);
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <span className={cn("size-2 rounded-full", dotClass(event.color))} />
            <span className="truncate">{event.title}</span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {typeLabels[event.type]} /{" "}
            {new Intl.DateTimeFormat(undefined, {
              hour: "2-digit",
              minute: "2-digit",
            }).format(eventDate)}
          </p>
        </div>
        {event.editable ? (
          <button
            aria-label={`Delete ${event.title}`}
            className="grid size-8 shrink-0 place-items-center rounded-xl text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            onClick={onDelete}
            type="button"
          >
            <Trash2 className="size-4" />
          </button>
        ) : null}
      </div>
      {event.description ? (
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{event.description}</p>
      ) : null}
    </div>
  );
}

function IconButton({
  ariaLabel,
  children,
  onClick,
}: {
  ariaLabel: string;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={ariaLabel}
      className="grid size-9 place-items-center rounded-xl border border-border bg-card/60 text-muted-foreground transition hover:bg-card-hover hover:text-foreground"
      onClick={onClick}
      type="button"
    >
      {children}
    </button>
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
