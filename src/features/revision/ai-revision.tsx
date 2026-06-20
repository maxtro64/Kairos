"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  CircleDot,
  Lightbulb,
  MessageSquare,
  Play,
  Sparkles,
  Target,
} from "lucide-react";

import { Button } from "@/components/ui/button";

type RevisionSubtask = {
  id: string;
  title: string;
  status: string;
  progress: number;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
};

type RevisionMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  recallQuestion: string | null;
  expectedAnswer?: string | null;
  practiceTask?: string | null;
  challengeRecommendation?: string | null;
};

type RevisionSession = {
  id: string;
  mode: "quick_refresh" | "guided_revision" | "deep_dive";
  summary: string | null;
  conceptTags: string[];
  analogiesUsed: string[];
  subtask: { title: string };
  messages: RevisionMessage[];
};

type AiRevisionProps = {
  activeTopic?: string;
  subtasks: RevisionSubtask[];
  sessions: RevisionSession[];
};

type Tab = "Summary" | "Key Concepts" | "Recall" | "Practice";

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

export function AiRevision({ activeTopic = "", subtasks, sessions }: AiRevisionProps) {
  const [activeTab, setActiveTab] = useState<Tab>("Summary");
  const [sessionList, setSessionList] = useState<RevisionSession[]>(sessions);
  const [activeSession, setActiveSession] = useState<RevisionSession | null>(sessions[0] ?? null);
  const [answer, setAnswer] = useState("");
  const [feedbackState, setFeedbackState] = useState("No recall answer submitted yet.");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedSubtask = useMemo(() => {
    const byTopic = subtasks.find(
      (subtask) => subtask.title === activeTopic || activeTopic.includes(subtask.title),
    );
    return byTopic ?? subtasks[0] ?? null;
  }, [activeTopic, subtasks]);

  const latestAssistant = useMemo(
    () => [...(activeSession?.messages ?? [])].reverse().find((message) => message.role === "assistant"),
    [activeSession],
  );

  const latestUser = useMemo(
    () => [...(activeSession?.messages ?? [])].reverse().find((message) => message.role === "user"),
    [activeSession],
  );

  const summary =
    activeSession?.summary ??
    latestAssistant?.content ??
    "Start an AI revision flow. Kairos will use failed challenges, doubts, notes, confidence, retention, and previous mistakes.";
  const keyConcepts =
    activeSession?.conceptTags.length
      ? activeSession.conceptTags
      : selectedSubtask
        ? [selectedSubtask.title, selectedSubtask.taskTitle, selectedSubtask.roadmapTitle]
        : ["No learning node selected"];
  const analogy =
    activeSession?.analogiesUsed[0] ??
    "Think of revision like tightening one loose bolt before the whole machine runs again.";
  const recallQuestion =
    latestAssistant?.recallQuestion ??
    `Explain ${selectedSubtask?.title ?? "this concept"} in your own words and give one example.`;
  const expectedAnswer =
    latestAssistant?.expectedAnswer ??
    "A strong answer explains the idea, why it works, and one concrete example.";
  const practiceTask =
    latestAssistant?.practiceTask ??
    `Create one small example for ${selectedSubtask?.title ?? "this concept"} and identify the likely mistake.`;
  const challengeRecommendation =
    latestAssistant?.challengeRecommendation ??
    "After recall, take an Understanding Challenge to prove the concept.";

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

  function startRevision() {
    if (!selectedSubtask) {
      setError("Create a subtask first. AI revision needs a learning node.");
      return;
    }

    run(async () => {
      const data = (await api("/api/revision/sessions", {
        method: "POST",
        body: JSON.stringify({ subtaskId: selectedSubtask.id, mode: "guided_revision" }),
      })) as { session: RevisionSession };
      setActiveSession(data.session);
      setSessionList((current) => [data.session, ...current.filter((item) => item.id !== data.session.id)]);
      setFeedbackState("Revision generated. Answer the recall question when ready.");
      setActiveTab("Summary");
    });
  }

  function submitAnswer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeSession || !answer.trim()) return;

    const submitted = answer;
    setAnswer("");
    setFeedbackState("Checking your recall answer...");
    run(async () => {
      const data = (await api(`/api/revision/sessions/${activeSession.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ message: submitted }),
      })) as { session: RevisionSession };
      setActiveSession(data.session);
      setSessionList((current) => [data.session, ...current.filter((item) => item.id !== data.session.id)]);
      setFeedbackState("Feedback saved to revision history.");
    });
  }

  const flowSteps = ["Diagnose", "Explain", "Recall", "Practice"];
  const confidenceLabel = selectedSubtask
    ? selectedSubtask.progress >= 70
      ? "Stable"
      : selectedSubtask.progress >= 35
        ? "Learning"
        : "Needs repair"
    : "No node";

  return (
    <section className="learnos-panel flex min-h-[42rem] flex-col overflow-hidden text-left" style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}>
      <div className="relative z-10 grid min-h-0 flex-1 grid-rows-[auto_minmax(0,1fr)] gap-4 p-4 sm:p-5">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-ai/25 bg-ai/10 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.22em] text-ai">
              <Sparkles className="size-3.5 animate-pulse" />
              AI Smart Revision
            </span>
            <h2 className="mt-3 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {selectedSubtask?.title ?? (activeTopic || "Choose a learning node")}
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-muted-foreground sm:text-sm">
              {selectedSubtask
                ? `${selectedSubtask.goalTitle} / ${selectedSubtask.roadmapTitle} / ${selectedSubtask.taskTitle}`
                : "Start from a subtask so Kairos can ground revision in notes, doubts, weak areas, and challenge history."}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs sm:min-w-80">
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                State
              </span>
              <strong className="mt-1 block text-sm text-foreground">{confidenceLabel}</strong>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Progress
              </span>
              <strong className="mt-1 block text-sm text-foreground">{selectedSubtask?.progress ?? 0}%</strong>
            </div>
            <div className="rounded-2xl border border-ai/25 bg-ai/10 p-3">
              <span className="block text-[9px] font-bold uppercase tracking-[0.18em] text-ai">
                History
              </span>
              <strong className="mt-1 block text-sm text-foreground">{sessionList.length}</strong>
            </div>
          </div>
        </div>

        <div className="grid min-h-0 gap-3 md:grid-cols-[0.95fr_1.55fr]">
          <aside className="min-h-0 space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-black/20 p-3 learnos-scrollbar">
            <div className="rounded-2xl border border-ai/25 bg-ai/10 p-4">
              <div className="flex items-center gap-3">
                <div className="grid size-11 place-items-center rounded-2xl border border-ai/30 bg-ai/20 text-ai">
                  <BrainCircuit className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Mentor diagnosis</p>
                  <p className="text-[11px] text-muted-foreground">Grounded, concise, challenge-aware</p>
                </div>
              </div>
              <div className="mt-4 grid gap-2">
                {flowSteps.map((step, index) => (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground" key={step}>
                    <span className="grid size-6 place-items-center rounded-full border border-white/10 bg-white/[0.04] text-[10px] font-bold text-foreground">
                      {index + 1}
                    </span>
                    <span>{step}</span>
                    {index < flowSteps.length - 1 ? <ArrowRight className="ml-auto size-3 text-ai/70" /> : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <span className="learnos-kicker">Current focus</span>
              <p className="mt-2 text-sm font-semibold text-foreground">
                {keyConcepts[0] ?? "No concept selected"}
              </p>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                Kairos will prioritize weak signals over raw recency so this feels like mentoring, not chat.
              </p>
            </div>

            <Button
              className="h-11 w-full justify-center rounded-2xl bg-ai text-sm font-semibold text-ai-foreground shadow-[0_18px_48px_rgb(124_58_237_/_0.22)]"
              disabled={isPending || !selectedSubtask}
              onClick={startRevision}
              type="button"
              variant="ai"
            >
              <Sparkles className="size-4" />
              {isPending ? "Kairos is thinking..." : activeSession ? "Regenerate Mentor Flow" : "Start Mentor Flow"}
            </Button>
          </aside>

          <div className="flex min-h-0 min-w-0 flex-col rounded-2xl border border-white/10 bg-white/[0.025] p-3 sm:p-4">
            <div className="mb-4 grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-black/25 p-1.5 sm:grid-cols-4">
              {(["Summary", "Key Concepts", "Recall", "Practice"] as const).map((tab) => (
                <button
                  className={`rounded-xl px-3 py-2 text-[11px] font-bold transition-all ${
                    activeTab === tab
                      ? "bg-ai text-ai-foreground shadow-[0_10px_30px_rgb(124_58_237_/_0.22)]"
                      : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground"
                  }`}
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  type="button"
                >
                  {tab}
                </button>
              ))}
            </div>

            {error ? (
              <p className="mb-4 flex items-start gap-2 rounded-2xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                {error}
              </p>
            ) : null}

            <div className="min-h-[22rem] flex-1 overflow-y-auto rounded-2xl border border-white/10 bg-black/25 p-4 text-sm leading-6 text-muted-foreground learnos-scrollbar">
        {activeTab === "Summary" ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="size-4 text-ai" />
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-foreground">Mentor explanation</h3>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-7 text-foreground/85">{summary}</p>
            <div className="rounded-2xl border border-ai/25 bg-ai/10 p-4">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-ai">
                <Sparkles className="size-3.5" />
                Analogy first
              </span>
              <p className="text-sm leading-6 text-foreground/85">{analogy}</p>
            </div>
          </div>
        ) : null}

        {activeTab === "Key Concepts" ? (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              <BookOpen className="size-4 text-ai" />
              Key concepts to repair
            </h3>
            <div className="grid gap-2">
              {keyConcepts.map((concept, index) => (
                <div
                  className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.035] p-3"
                  key={`${concept}-${index}`}
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl border border-ai/20 bg-ai/10 text-xs font-bold text-ai">
                    {index + 1}
                  </span>
                  <span className="font-semibold text-foreground">{concept}</span>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-challenge/25 bg-challenge/10 p-4 text-challenge">
              <span className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]">
                <Target className="size-3.5" />
                Common mistake
              </span>
              <p className="text-sm leading-6 text-foreground/80">
                {latestAssistant?.content
                  ? "Check the latest feedback below before retaking a challenge."
                  : "Familiarity is not proof. You still need recall evidence."}
              </p>
            </div>
          </div>
        ) : null}

        {activeTab === "Recall" ? (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              <MessageSquare className="size-4 text-ai" />
              Recall check
            </h3>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Your prompt
              </span>
              <p className="text-base leading-7 text-foreground">{recallQuestion}</p>
            </div>
            <form className="space-y-3" onSubmit={submitAnswer}>
              <textarea
                className="min-h-32 w-full resize-none rounded-2xl border border-white/10 bg-black/35 p-4 text-sm text-foreground outline-none transition focus:border-ai/50 focus:ring-4 focus:ring-ai/10"
                disabled={!activeSession || isPending}
                onChange={(event) => setAnswer(event.target.value)}
                placeholder="Explain here in your own words..."
                value={answer}
              />
              <Button className="h-10 rounded-2xl bg-ai text-ai-foreground" disabled={!activeSession || isPending} size="sm" type="submit" variant="ai">
                <CircleDot className="size-4" />
                Submit Recall
              </Button>
            </form>
            <div className="rounded-2xl border border-white/10 bg-white/[0.025] p-4">
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
                Expected answer
              </span>
              <p className="text-sm leading-6 text-foreground/80">{expectedAnswer}</p>
            </div>
            <div className="rounded-2xl border border-success/25 bg-success/10 p-4 text-success">
              <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em]">
                <CheckCircle2 className="size-3.5" />
                Feedback state
              </span>
              <p className="mt-2 text-sm leading-6 text-foreground/80">{feedbackState}</p>
              {latestUser ? (
                <p className="mt-3 rounded-xl border border-white/10 bg-black/20 p-3 text-xs text-foreground/70">
                  Latest answer saved: {latestUser.content}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {activeTab === "Practice" ? (
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-foreground">
              <Target className="size-4 text-challenge" />
              Practice task
            </h3>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-4">
              <p className="text-sm leading-6 text-foreground/85">{practiceTask}</p>
            </div>
            <div className="rounded-2xl border border-challenge/25 bg-challenge/10 p-4 text-challenge">
              <span className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em]">
                Challenge recommendation
              </span>
              <p className="text-sm leading-6 text-foreground/85">{challengeRecommendation}</p>
            </div>
            <Button className="h-10 rounded-2xl bg-challenge text-challenge-foreground" size="sm" type="button" variant="challenge">
              Start Practice <Play className="ml-1 size-3.5 fill-current" />
            </Button>
          </div>
        ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
