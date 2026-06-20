"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { AlertTriangle, Brain, CheckCircle2, Clock, RefreshCw, Search, Swords } from "lucide-react";

import { Button } from "@/components/ui/button";
import { completeMissionStep } from "@/features/mission/client";

type RevisionTab = "Due" | "Completed" | "All";
type RevisionPriority = "High" | "Medium" | "Low";

type RevisionItem = {
  id: string;
  subtaskId: string;
  sessionId?: string;
  topic: string;
  priority: RevisionPriority;
  confidence: number;
  retentionStatus: string;
  dueAt: string;
  dueLabel: string;
  reason: string;
  source:
    | "retention"
    | "weak_concept"
    | "failed_challenge"
    | "doubt"
    | "low_confidence"
    | "completed";
  path: { goal: string; roadmap: string; task: string };
  completedAt?: string | null;
};

type RevisionResponse = { items: RevisionItem[] };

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

function endpointForTab(tab: RevisionTab) {
  if (tab === "Completed") return "/api/revision/completed";
  if (tab === "All") return "/api/revision/all";
  return "/api/revision/due";
}

function priorityColor(priority: RevisionPriority) {
  if (priority === "High") return "border-destructive/30 bg-destructive/10 text-destructive";
  if (priority === "Medium") return "border-challenge/30 bg-challenge/10 text-challenge";
  return "border-revision/30 bg-revision/10 text-revision";
}

function sourceLabel(source: RevisionItem["source"]) {
  if (source === "failed_challenge") return "Failed challenge";
  if (source === "weak_concept") return "Weak concept";
  if (source === "low_confidence") return "Low confidence";
  if (source === "retention") return "Retention";
  if (source === "doubt") return "Open doubt";
  return "Completed";
}

export function RevisionHub({ onSelectTopic }: { onSelectTopic?: (topic: string) => void }) {
  const [activeTab, setActiveTab] = useState<RevisionTab>("Due");
  const [items, setItems] = useState<RevisionItem[]>([]);
  const [startedSessions, setStartedSessions] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("Loading revision items...");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");
  const completedMissionStepsRef = useRef(new Set<string>());

  const counts = useMemo(
    () => ({
      due: items.filter((item) => item.source !== "completed").length,
      completed: items.filter((item) => item.source === "completed").length,
    }),
    [items],
  );

  const visibleItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return items;
    return items.filter((item) =>
      [item.topic, item.reason, item.path.goal, item.path.roadmap, item.path.task, sourceLabel(item.source)]
        .join(" ")
        .toLowerCase()
        .includes(normalized),
    );
  }, [items, query]);

  async function refresh(tab = activeTab) {
    const data = (await api(endpointForTab(tab))) as RevisionResponse;
    setItems(data.items);
    setMessage(data.items.length === 0 ? "No revision items in this view" : "Revision items loaded");
  }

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

  useEffect(() => {
    let cancelled = false;
    api(endpointForTab(activeTab))
      .then((data: RevisionResponse) => {
        if (cancelled) return;
        setItems(data.items);
        setMessage(data.items.length === 0 ? "No revision items in this view" : "Revision items loaded");
      })
      .catch((caught) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : "Failed to load revisions");
      });
    return () => {
      cancelled = true;
    };
  }, [activeTab]);

  function startRevision(item: RevisionItem) {
    run(async () => {
      const data = (await api("/api/revision/start", {
        method: "POST",
        body: JSON.stringify({ subtaskId: item.subtaskId, mode: "guided_revision" }),
      })) as { session: { id: string } | null };
      if (data.session?.id) {
        setStartedSessions((current) => ({ ...current, [item.subtaskId]: data.session!.id }));
      }
      onSelectTopic?.(item.topic);
      setMessage("Revision session started");
    });
  }

  function completeRevision(item: RevisionItem) {
    const sessionId = item.sessionId ?? startedSessions[item.subtaskId];
    if (!sessionId) {
      setError("Start a revision session before completing it.");
      return;
    }

    run(async () => {
      await api("/api/revision/complete", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      });
      const missionStepId = `revision:${item.subtaskId}`;
      if (!completedMissionStepsRef.current.has(missionStepId)) {
        try {
          completedMissionStepsRef.current.add(missionStepId);
          await completeMissionStep(missionStepId);
        } catch (caught) {
          completedMissionStepsRef.current.delete(missionStepId);
          setError(caught instanceof Error ? caught.message : "Revision completed, but mission progress did not update.");
        }
      }
      setStartedSessions((current) => {
        const next = { ...current };
        delete next[item.subtaskId];
        return next;
      });
      await refresh(activeTab);
      setMessage("Revision completed");
    });
  }

  return (
    <section className="learnos-panel flex min-h-[42rem] flex-col p-4" style={{ "--learnos-glow": "var(--revision)" } as React.CSSProperties}>
      <div className="relative z-10 flex min-h-0 flex-1 flex-col space-y-4">
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-ai">
              <Brain className="size-4" />
              Revision Queue
            </span>
            <h2 className="mt-1 text-lg font-semibold tracking-tight text-foreground">What needs repair?</h2>
          </div>
          <Button
            aria-label="Refresh revision queue"
            className="size-9 rounded-xl px-0"
            disabled={isPending}
            onClick={() => run(() => refresh(activeTab))}
            size="icon"
            type="button"
            variant="ghost"
          >
            <RefreshCw className={`size-4 ${isPending ? "animate-spin" : ""}`} />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-2xl border border-challenge/20 bg-challenge/10 p-3">
            <span className="text-[9px] uppercase tracking-[0.18em] text-challenge">Due signals</span>
            <p className="mt-1 text-xl font-semibold text-foreground">{counts.due}</p>
          </div>
          <div className="rounded-2xl border border-success/20 bg-success/10 p-3">
            <span className="text-[9px] uppercase tracking-[0.18em] text-success">Completed</span>
            <p className="mt-1 text-xl font-semibold text-foreground">{counts.completed}</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/10 bg-black/20 p-1.5">
          {(["Due", "Completed", "All"] as const).map((tab) => (
            <button
              className={`min-h-9 flex-1 rounded-xl px-3 py-2 text-[11px] font-bold transition-all ${
                activeTab === tab
                  ? "bg-ai text-ai-foreground shadow-[0_12px_28px_rgb(168_85_247_/_0.18)]"
                  : "text-muted-foreground hover:bg-white/[0.05] hover:text-foreground"
              }`}
              key={tab}
              onClick={() => setActiveTab(tab)}
              type="button"
            >
              {tab}
            </button>
          ))}
        </div>

        <label className="flex h-10 items-center gap-2 rounded-2xl border border-white/10 bg-black/20 px-3 text-xs text-muted-foreground focus-within:border-ai/40 focus-within:ring-4 focus-within:ring-ai/10">
          <Search className="size-4" />
          <input
            className="h-full min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-muted-foreground/60"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search concepts, reasons..."
            value={query}
          />
        </label>

        {error ? (
          <div className="flex gap-2 rounded-2xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">{message}</p>
        )}

        <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto pr-1 learnos-scrollbar">
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-white/[0.025] p-5 text-sm leading-6 text-muted-foreground">
              No revision items here. Failed challenges, open doubts, retention checks, and low-confidence concepts will appear automatically.
            </div>
          ) : (
          visibleItems.map((item) => {
            const sessionStarted = Boolean(item.sessionId ?? startedSessions[item.subtaskId]);
            return (
              <div
                className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left transition hover:border-ai/25 hover:bg-white/[0.05]"
                key={item.id}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-foreground">{item.topic}</h4>
                    <span className="mt-1 block text-[10px] text-muted-foreground">
                      {item.path.goal} / {item.path.roadmap}
                    </span>
                  </div>
                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${priorityColor(item.priority)}`}>
                    {item.priority}
                  </span>
                </div>

                <p className="line-clamp-2 text-xs leading-5 text-muted-foreground">{item.reason}</p>

                <div className="grid grid-cols-2 gap-2 border-y border-white/10 py-2 text-xs">
                  <div>
                    <span className="block text-[9px] text-muted-foreground">Confidence</span>
                    <span className="font-semibold text-foreground">{item.confidence}%</span>
                  </div>
                  <div>
                    <span className="block text-[9px] text-muted-foreground">Retention</span>
                    <span className="font-semibold text-destructive">{item.retentionStatus}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="size-3.5" />
                    {item.dueLabel}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.035] px-2 py-0.5">
                    {sourceLabel(item.source)}
                  </span>
                </div>

                <div className="grid gap-2 pt-1 sm:grid-cols-2">
                  {item.source === "completed" ? (
                    <span className="inline-flex h-9 items-center justify-center gap-1 rounded-xl border border-success/20 bg-success/10 px-3 text-[10px] font-bold text-success sm:col-span-2">
                      <CheckCircle2 className="size-3.5" /> Completed
                    </span>
                  ) : (
                    <>
                      <Button
                        className="h-9 rounded-xl text-[10px]"
                        disabled={isPending}
                        onClick={() => startRevision(item)}
                        size="sm"
                        type="button"
                        variant="ai"
                      >
                        <Brain className="mr-1 size-3.5" />
                        {sessionStarted ? "Restart" : "Start Revision"}
                      </Button>
                      <Button
                        className="h-9 rounded-xl border-white/10 text-[10px]"
                        disabled={!sessionStarted || isPending}
                        onClick={() => completeRevision(item)}
                        size="sm"
                        type="button"
                        variant="secondary"
                      >
                        <CheckCircle2 className="mr-1 size-3.5 text-emerald-400" />
                        Complete
                      </Button>
                      <Button className="h-9 rounded-xl border-white/10 text-[10px] sm:col-span-2" size="sm" type="button" variant="secondary">
                        <Swords className="mr-1 size-3.5 text-orange-400" /> Challenge
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </section>
  );
}
