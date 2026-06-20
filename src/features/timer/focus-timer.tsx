"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Pause,
  Play,
  Plus,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { completeStudyMissionStep } from "@/features/timer/focus-mission";
import { parseStoredFocusSession } from "@/features/timer/recovery";

const FocusCompanion = dynamic(
  () => import("@/features/timer/focus-companion").then((mod) => mod.FocusCompanion),
  { ssr: false }
);

const FocusNotesEditor = dynamic(
  () => import("@/features/timer/focus-notes-editor").then((mod) => mod.FocusNotesEditor),
  {
    ssr: false,
    loading: () => (
      <div className="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground sm:p-5">
        Loading notes workspace...
      </div>
    ),
  },
);

type SubtaskOption = {
  id: string;
  title: string;
  status: string;
  progress: number;
  notesCount: number;
  challengesCount: number;
  challengeReady: boolean;
  belt: string;
  confidenceScore: number;
  retentionScore: number;
  taskId: string;
  taskTitle: string;
  roadmapId: string;
  roadmapTitle: string;
  goalId: string;
  goalTitle: string;
};

type SessionItem = {
  id: string;
  subtaskId: string;
  status: "running" | "paused" | "completed" | "abandoned";
  startedAt: string;
  pausedAt: string | null;
  endedAt: string | null;
  accumulatedSeconds: number;
  durationSeconds: number;
  quickNote: string | null;
  qualityRating: number | null;
  confusionFlag: boolean;
  lastSavedAt: string;
  subtask: {
    id: string;
    title: string;
    task: {
      id: string;
      title: string;
      roadmap: {
        id: string;
        title: string;
        goal: { id: string; title: string };
      };
    };
  };
  notes?: Array<{ id: string; contentText: string; updatedAt: string }>;
};

type CompletionSummary = {
  durationSeconds: number;
  qualityRating: number;
  confusionFlag: boolean;
  noteState: "idle" | "saving" | "saved" | "error";
  doubtsCaptured: number;
  notesSaved: boolean;
  missionProgress: number | null;
  missionFeedback?: { title: string; body: string; tone: string } | null;
  missionWarning?: string | null;
  nextRecommendation: string;
  subtaskId: string;
  subtaskTitle: string;
};

type FocusTimerProps = {
  subtasks: SubtaskOption[];
  activeSession: SessionItem | null;
  previousSessions: SessionItem[];
};

const storageKey = "kairos.activeFocusSession";
const targetSeconds = 45 * 60;
const qualityOptions = [
  { value: 1, label: "Poor", stars: "⭐" },
  { value: 2, label: "Fair", stars: "⭐⭐" },
  { value: 3, label: "Good", stars: "⭐⭐⭐" },
  { value: 4, label: "Great", stars: "⭐⭐⭐⭐" },
  { value: 5, label: "Deep Focus", stars: "⭐⭐⭐⭐⭐" },
] as const;

function formatDuration(totalSeconds: number) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

function getLiveElapsed(session: SessionItem | null, fallback: number) {
  if (!session) return fallback;
  if (session.status !== "running") return session.durationSeconds;

  const startedAt = new Date(session.startedAt).getTime();
  if (Number.isNaN(startedAt)) return fallback;

  return Math.max(
    session.durationSeconds,
    session.accumulatedSeconds + Math.floor((Date.now() - startedAt) / 1000),
  );
}

function qualityLabel(value: number | null | undefined) {
  const option = qualityOptions.find((item) => item.value === value);
  return option ? `${option.stars} ${option.label}` : "Not rated";
}

function FocusStudyLoop() {
  return (
    <div className="group relative z-10 mx-auto mb-4 w-full max-w-[360px] overflow-hidden rounded-2xl border border-ai/20 bg-background/35 p-2 shadow-[0_0_35px_rgb(168_85_247_/_0.12)] transition duration-300 hover:-translate-y-0.5 hover:border-ai/35 hover:shadow-[0_0_45px_rgb(168_85_247_/_0.18)]">
      <Image
        alt="Animated study companion writing notes at a desk"
        className="h-auto w-full rounded-xl object-cover transition duration-300 group-hover:scale-[1.015]"
        decoding="async"
        height={240}
        loading="eager"
        priority
        src="/focus-study-loop.gif"
        unoptimized
        width={360}
      />
      <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl border border-border/70 bg-background/80 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground backdrop-blur-md">
        <span>Live focus loop</span>
        <span className="text-focus">Studying</span>
      </div>
    </div>
  );
}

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

export function FocusTimer({
  activeSession,
  previousSessions,
  subtasks,
}: FocusTimerProps) {
  const searchParams = useSearchParams();
  const requestedSubtaskId = searchParams.get("subtaskId") ?? "";
  const contextParams = useMemo(() => {
    const params = new URLSearchParams();
    for (const key of ["goalId", "roadmapId", "taskId", "subtaskId", "conceptId", "source"]) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
    return params.toString();
  }, [searchParams]);
  const [session, setSession] = useState(activeSession);
  const [selectedSubtaskId, setSelectedSubtaskId] = useState(
    activeSession?.subtaskId ??
      (requestedSubtaskId && subtasks.some((subtask) => subtask.id === requestedSubtaskId)
        ? requestedSubtaskId
        : subtasks[0]?.id ?? "")
  );
  const [elapsed, setElapsed] = useState(
    getLiveElapsed(activeSession, activeSession?.durationSeconds ?? 0),
  );
  const [quickNote, setQuickNote] = useState(activeSession?.quickNote ?? "");
  const [doubtText, setDoubtText] = useState("");
  const [qualityRating, setQualityRating] = useState(activeSession?.qualityRating ?? 3);
  const [confusionFlag, setConfusionFlag] = useState(
    activeSession?.confusionFlag ?? false
  );
  const [breakMode, setBreakMode] = useState(false);
  const [completedVisual, setCompletedVisual] = useState(false);
  const [completionSummary, setCompletionSummary] = useState<CompletionSummary | null>(null);
  const [noteAutosaveState, setNoteAutosaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [isEndingSession, setIsEndingSession] = useState(false);
  const [doubtsCaptured, setDoubtsCaptured] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const lastAutosave = useRef(0);
  const endingSessionRef = useRef(false);
  const completedMissionSubtasksRef = useRef(new Set<string>());

  const selectedSubtask = useMemo(
    () => subtasks.find((subtask) => subtask.id === selectedSubtaskId),
    [selectedSubtaskId, subtasks]
  );
  const activeContext = {
    goalId: selectedSubtask?.goalId ?? session?.subtask.task.roadmap.goal.id,
    goalTitle: selectedSubtask?.goalTitle ?? session?.subtask.task.roadmap.goal.title,
    roadmapId: selectedSubtask?.roadmapId ?? session?.subtask.task.roadmap.id,
    roadmapTitle: selectedSubtask?.roadmapTitle ?? session?.subtask.task.roadmap.title,
    taskId: selectedSubtask?.taskId ?? session?.subtask.task.id,
    taskTitle: selectedSubtask?.taskTitle ?? session?.subtask.task.title,
    subtaskId: selectedSubtask?.id ?? session?.subtask.id ?? session?.subtaskId,
    subtaskTitle: selectedSubtask?.title ?? session?.subtask.title,
  };
  const preservedContext = useMemo(() => {
    const params = new URLSearchParams(contextParams);
    if (activeContext.goalId) params.set("goalId", activeContext.goalId);
    if (activeContext.roadmapId) params.set("roadmapId", activeContext.roadmapId);
    if (activeContext.taskId) params.set("taskId", activeContext.taskId);
    if (activeContext.subtaskId) params.set("subtaskId", activeContext.subtaskId);
    if (!params.get("source")) params.set("source", "focus");
    return params.toString();
  }, [
    activeContext.goalId,
    activeContext.roadmapId,
    activeContext.subtaskId,
    activeContext.taskId,
    contextParams,
  ]);
  const contextSuffix = preservedContext ? `?${preservedContext}` : "";
  const askAiHref = selectedSubtask
    ? `/ai-chat?${new URLSearchParams({
        ...(preservedContext ? Object.fromEntries(new URLSearchParams(preservedContext)) : {}),
        subtaskId: activeContext.subtaskId ?? selectedSubtask.id,
        ...(session ? { sessionId: session.id } : {}),
      }).toString()}`
    : "/ai-chat";

  const sessionProgress = Math.min(100, Math.round((elapsed / targetSeconds) * 100));
  const companionStatus = completedVisual
    ? "completed"
    : breakMode
      ? "break"
      : session?.status === "running" && sessionProgress >= 45
        ? "deep_focus"
        : session?.status === "running"
          ? "running"
          : session?.status === "paused"
            ? "paused"
            : "idle";

  const focusState = breakMode
    ? "Break mode"
    : session?.status === "running" && sessionProgress >= 70
      ? "Tired but focused"
      : session?.status === "running" && sessionProgress >= 35
        ? "Deep focus"
        : session?.status === "running"
          ? "Warming up"
          : session?.status === "paused"
            ? "Paused"
          : "Preparing";

  async function save(action: "pause" | "resume" | "autosave" | "end") {
    if (!session) return;
    if (action === "end") {
      if (endingSessionRef.current) return;
      endingSessionRef.current = true;
      setIsEndingSession(true);
    }

    try {
      const data = (await api(`/api/focus/sessions/${session.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action,
          quickNote,
          qualityRating,
          confusionFlag,
        }),
      })) as { session: SessionItem };

      if (action === "end") {
        let missionFeedback: CompletionSummary["missionFeedback"] = null;
        let missionWarning: string | null = null;
        let missionProgress: number | null = null;
        try {
          if (!completedMissionSubtasksRef.current.has(session.subtaskId)) {
            const mission = await completeStudyMissionStep(fetch, session.subtaskId);
            completedMissionSubtasksRef.current.add(session.subtaskId);
            missionFeedback = mission.mission?.completionFeedback ?? null;
            missionProgress = mission.mission?.progress ?? null;
          }
        } catch (caught) {
          missionWarning =
            caught instanceof Error
              ? caught.message
              : "Focus session completed, but mission progress could not be updated.";
        }

        setCompletionSummary({
          durationSeconds: data.session.durationSeconds,
          qualityRating,
          confusionFlag,
          noteState: noteAutosaveState,
          doubtsCaptured,
          notesSaved: noteAutosaveState === "saved" || Boolean(session.notes?.[0]?.contentText),
          missionProgress,
          missionFeedback,
          missionWarning,
          nextRecommendation: confusionFlag
            ? "Revise this weak area before attempting a challenge."
            : "Continue the mission or prove this node with a challenge.",
          subtaskId: session.subtaskId,
          subtaskTitle: session.subtask.title,
        });
        setCompletedVisual(true);
        setBreakMode(false);
        setSession(null);
        setElapsed(0);
        localStorage.removeItem(storageKey);
        return;
      }

      setSession(data.session);
      setElapsed(getLiveElapsed(data.session, data.session.durationSeconds));
    } finally {
      if (action === "end") {
        endingSessionRef.current = false;
        setIsEndingSession(false);
      }
    }
  }

  useEffect(() => {
    if (!session) {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = parseStoredFocusSession<SessionItem>(stored);
        if (parsed) {
          window.setTimeout(() => {
            setSession(parsed);
            setSelectedSubtaskId(parsed.subtaskId);
            setElapsed(getLiveElapsed(parsed, parsed.localElapsed ?? parsed.durationSeconds));
            setQuickNote(parsed.quickNote ?? "");
            setQualityRating(parsed.qualityRating ?? 3);
            setConfusionFlag(parsed.confusionFlag);
          }, 0);
        } else {
          localStorage.removeItem(storageKey);
        }
      }
    }
  }, [session]);

  useEffect(() => {
    let cancelled = false;
    async function recoverActiveSession() {
      try {
        const data = (await api("/api/focus/sessions/active")) as { session: SessionItem | null };
        if (cancelled || !data.session) return;
        setSession(data.session);
        setSelectedSubtaskId(data.session.subtaskId);
        setElapsed(getLiveElapsed(data.session, data.session.durationSeconds));
        setQuickNote(data.session.quickNote ?? "");
        setQualityRating(data.session.qualityRating ?? 3);
        setConfusionFlag(data.session.confusionFlag);
      } catch {
        // Local storage recovery above remains the offline fallback.
      }
    }

    void recoverActiveSession();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!session) {
      localStorage.removeItem(storageKey);
      return;
    }

    localStorage.setItem(
      storageKey,
      JSON.stringify({
        ...session,
        localElapsed: elapsed,
        quickNote,
        qualityRating,
        confusionFlag,
      })
    );
  }, [confusionFlag, elapsed, qualityRating, quickNote, session]);

  useEffect(() => {
    if (!session || session.status !== "running" || breakMode) {
      return;
    }

    const interval = window.setInterval(() => {
      setElapsed((current) => getLiveElapsed(session, current + 1));
    }, 1000);

    return () => window.clearInterval(interval);
  }, [breakMode, session]);

  useEffect(() => {
    if (!session || session.status !== "running") return;
    if (elapsed > 0 && elapsed % 30 === 0 && lastAutosave.current !== elapsed) {
      lastAutosave.current = elapsed;
      void api(`/api/focus/sessions/${session.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          action: "autosave",
          quickNote,
          qualityRating,
          confusionFlag,
        }),
      });
    }
  }, [confusionFlag, elapsed, qualityRating, quickNote, session]);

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

  function start() {
    if (!selectedSubtaskId) {
      setError("Create a subtask first. Focus sessions always start from a subtask.");
      return;
    }

    run(async () => {
      const data = (await api("/api/focus/sessions", {
        method: "POST",
        body: JSON.stringify({ subtaskId: selectedSubtaskId, quickNote }),
      })) as { session: SessionItem };
      setSession(data.session);
      setCompletionSummary(null);
      setDoubtsCaptured(0);
      setElapsed(0);
      setBreakMode(false);
      lastAutosave.current = 0;
    });
  }

  function addDoubt() {
    if (!session) {
      setError("Start a focus session before adding a doubt.");
      return;
    }
    const doubt = doubtText.trim();
    if (!doubt) {
      setError("Write the doubt first, then add it to this session.");
      return;
    }
    run(async () => {
      await api(`/api/focus/sessions/${session.id}/doubts`, {
        method: "POST",
        body: JSON.stringify({ doubt }),
      });
      setConfusionFlag(true);
      setDoubtsCaptured((current) => current + 1);
      setQuickNote(doubt);
      setDoubtText("");
    });
  }

  function markWeakArea() {
    if (!session) {
      setError("Start a focus session before marking a weak area.");
      return;
    }
    run(async () => {
      await api(`/api/focus/sessions/${session.id}/weak-area`, { method: "POST" });
      setConfusionFlag(true);
    });
  }

  return (
    <div className="space-y-6">
      {error ? (
        <div className="rounded-2xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-100">
          {error}
        </div>
      ) : null}

      {completionSummary ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur-xl">
          <div className="w-full max-w-3xl rounded-3xl border border-focus/20 bg-card p-5 text-sm text-foreground shadow-[0_0_60px_rgb(16_185_129_/_0.18)] sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-focus">
                  Focus complete
                </p>
                <h2 className="mt-2 flex items-center gap-2 text-2xl font-extrabold">
                  <CheckCircle2 className="size-6 text-focus" />
                  {completionSummary.subtaskTitle}
                </h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {completionSummary.nextRecommendation}
                </p>
              </div>
              <Button
                className="self-start"
                onClick={() => setCompletionSummary(null)}
                type="button"
                variant="ghost"
              >
                Close
              </Button>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <CompletionMetric label="Session duration" value={formatDuration(completionSummary.durationSeconds)} />
              <CompletionMetric label="Notes saved" value={completionSummary.notesSaved ? "Yes" : completionSummary.noteState} />
              <CompletionMetric label="Doubts captured" value={`${completionSummary.doubtsCaptured}`} />
              <CompletionMetric label="Weak area flagged" value={completionSummary.confusionFlag ? "Yes" : "No"} />
              <CompletionMetric label="Quality rating" value={qualityLabel(completionSummary.qualityRating)} />
              <CompletionMetric
                label="Mission progress gained"
                value={
                  completionSummary.missionProgress !== null
                    ? `${completionSummary.missionProgress}% mission`
                    : completionSummary.missionFeedback
                      ? "Updated"
                      : "Pending"
                }
              />
            </div>

            {completionSummary.missionFeedback ? (
              <p className="mt-4 rounded-xl border border-focus/20 bg-focus/10 p-3 text-xs leading-5 text-focus">
                {completionSummary.missionFeedback.title}: {completionSummary.missionFeedback.body}
              </p>
            ) : null}
            {completionSummary.missionWarning ? (
              <p className="mt-4 rounded-xl border border-warning/20 bg-warning/10 p-3 text-xs leading-5 text-warning">
                {completionSummary.missionWarning}
              </p>
            ) : null}

            <div className="mt-5 grid gap-2 sm:grid-cols-3">
              <Button asChild variant="focus">
                <Link href="/dashboard">Continue Mission</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href={`/learning-tree${contextSuffix}`}>Back to Learning Tree</Link>
              </Button>
              <Button onClick={() => setCompletionSummary(null)} type="button" variant="ghost">
                Close
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* 6. FOCUS CHAMBER (STUDY MODE) - 3 Column Layout */}
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        {/* LEFT COLUMN: Current Context */}
        <div className="space-y-4 xl:col-span-3">
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-ai">
              Current Context
            </span>

            <div className="space-y-2.5">
              <div>
                <span className="text-[10px] text-gray-500 block">Learning Path</span>
                <div className="mt-1 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs leading-5">
                  <span className="font-bold text-white">{activeContext.goalTitle ?? "Goal"}</span>
                  <span className="px-1.5 text-white/30">&gt;</span>
                  <span className="font-bold text-white">{activeContext.roadmapTitle ?? "Roadmap"}</span>
                  <span className="px-1.5 text-white/30">&gt;</span>
                  <span className="font-bold text-white">{activeContext.taskTitle ?? "Task"}</span>
                  <span className="px-1.5 text-white/30">&gt;</span>
                  <span className="font-bold text-[#7c3aed]">
                    {activeContext.subtaskTitle ?? "Subtask"}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-gray-500 block">Belt</span>
                <span className="text-xs font-bold text-emerald-400 capitalize">
                  {selectedSubtask?.belt ?? "white"} Belt
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block">Confidence</span>
                <span className="text-xs font-bold text-white">
                  {selectedSubtask?.confidenceScore ?? 0}%
                </span>
              </div>
            </div>
            <div className="border-t border-white/5 pt-3">
              <span className="text-[10px] text-gray-500 block">Focus Quality</span>
              <div className="mt-2 grid gap-1.5">
                {qualityOptions.map((option) => (
                  <button
                    aria-label={`Set focus quality to ${option.label}`}
                    className={`flex min-h-9 items-center justify-between rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition ${
                      qualityRating === option.value
                        ? "border-focus bg-focus text-focus-foreground"
                        : "border-white/10 bg-white/[0.03] text-white/55 hover:border-focus/40 hover:text-white"
                    }`}
                    disabled={isPending}
                    key={option.value}
                    onClick={() => setQualityRating(option.value)}
                    type="button"
                  >
                    <span className="font-mono">{option.stars}</span>
                    <span>{option.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Button asChild variant="secondary" className="h-9 border-white/10 text-xs">
                <Link href="/dashboard">Back to Mission</Link>
              </Button>
              <Button asChild variant="secondary" className="h-9 border-white/10 text-xs">
                <Link href={`/learning-tree${contextSuffix}`}>Back to Learning Tree</Link>
              </Button>
            </div>
            <label className="sr-only" htmlFor="focus-doubt-input">
              Current focus doubt
            </label>
            <textarea
              className="min-h-20 w-full resize-none rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none placeholder:text-white/35 focus:border-ai/50"
              disabled={!session || isPending}
              id="focus-doubt-input"
              onChange={(event) => setDoubtText(event.target.value)}
              placeholder={session ? "What feels unclear right now?" : "Start a session to add a doubt"}
              value={doubtText}
            />
            <Button disabled={isPending} variant="secondary" className="w-full text-xs h-10 border-white/10 justify-start" onClick={addDoubt}>
              <Plus className="size-4 mr-2" /> Add Doubt
            </Button>
            <Button asChild variant="secondary" className="w-full text-xs h-10 border-white/10 justify-start">
              <Link href={askAiHref}>
                <HelpCircle className="size-4 mr-2" /> Ask AI
              </Link>
            </Button>
            <Button disabled={isPending} variant="secondary" className="w-full text-xs h-10 border-white/10 justify-start" onClick={markWeakArea}>
              <AlertTriangle className="size-4 mr-2 text-rose-500" /> Mark Weak Area
            </Button>
          </div>

          {!session && (
            <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-revision">
                Target Unit
              </span>
              <select
                className="h-10 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-white outline-none cursor-pointer"
                onChange={(event) => setSelectedSubtaskId(event.target.value)}
                value={selectedSubtaskId}
              >
                {subtasks.map((subtask) => (
                  <option key={subtask.id} value={subtask.id} className="bg-[#0d111d]">
                    {subtask.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/35">
              Previous Sessions
            </span>
            {previousSessions.length ? (
              previousSessions.slice(0, 3).map((item) => (
                <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3" key={item.id}>
                  <p className="truncate text-xs font-bold text-white">{item.subtask.title}</p>
                  <p className="mt-1 text-[10px] text-white/40">
                    {formatDuration(item.durationSeconds)} / {qualityLabel(item.qualityRating)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-xs leading-5 text-white/40">No completed focus sessions yet.</p>
            )}
          </div>
        </div>

        {/* CENTER COLUMN: Companion, Timer & Controls */}
        <div className="flex min-w-0 flex-col items-center space-y-4 xl:col-span-5">
          <div className="relative w-full overflow-hidden rounded-2xl border border-border bg-card p-4 text-center shadow-xl sm:p-6">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(124,58,237,0.04),transparent_70%)] animate-pulse" />

            <FocusStudyLoop />

            <div className="relative z-10 w-full flex justify-center">
              <FocusCompanion progress={sessionProgress} status={companionStatus} className="max-w-[min(280px,78vw)]" />
            </div>

            <div className="relative z-10">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gray-500 block">
                Focus Time
              </span>
              <span className="mt-1 block text-5xl font-extrabold tracking-tight text-foreground drop-shadow-[0_0_20px_rgba(255,255,255,0.1)] sm:text-6xl lg:text-7xl">
                {formatDuration(elapsed)}
              </span>
              <span className="text-xs text-emerald-400 block mt-1">
                State: {focusState}
              </span>
            </div>

            <div className="relative z-10 flex gap-3 pt-3 border-t border-white/5">
              {!session ? (
                <Button disabled={isPending} variant="focus" className="h-11 flex-1 font-bold rounded-xl" onClick={start}>
                  <Play className="size-4 mr-2" /> Start Focus
                </Button>
              ) : session.status === "running" ? (
                <Button disabled={isPending} variant="secondary" className="h-11 flex-1 font-bold rounded-xl border-white/10" onClick={() => save("pause")}>
                  <Pause className="size-4 mr-2" /> Pause
                </Button>
              ) : (
                <Button disabled={isPending} variant="focus" className="h-11 flex-1 font-bold rounded-xl" onClick={() => save("resume")}>
                  <Play className="size-4 mr-2" /> Resume
                </Button>
              )}
              {session && (
                <Button disabled={isPending || isEndingSession} variant="challenge" className="h-11 px-6 font-bold rounded-xl" onClick={() => save("end")}>
                  End Session
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Notes Workspace */}
        <div className="min-w-0 space-y-4 xl:col-span-4">
          <FocusNotesEditor
            disabled={isPending}
            initialContent={session?.notes?.[0]?.contentText}
            onError={setError}
            onAutosaveStateChange={setNoteAutosaveState}
            quickNote={quickNote}
            session={session}
          />
        </div>
      </div>
    </div>
  );
}

function CompletionMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-background/45 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold text-foreground">{value}</p>
    </div>
  );
}
