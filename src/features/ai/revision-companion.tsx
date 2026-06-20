"use client";

import { FormEvent, useMemo, useState, useTransition } from "react";
import type { ReactNode } from "react";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  History,
  Lightbulb,
  MessageSquareText,
  Send,
  Sparkles,
  Target,
  WandSparkles,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { revisionModeMeta, type RevisionModeId } from "@/features/ai/types";
import { cn } from "@/lib/utils";

type SubtaskOption = {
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
  mode: RevisionModeId;
  summary: string | null;
  conceptTags: string[];
  analogiesUsed: string[];
  subtask: { title: string };
  messages: RevisionMessage[];
};

type RevisionCompanionProps = {
  subtasks: SubtaskOption[];
  sessions: RevisionSession[];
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

export function RevisionCompanion({ subtasks, sessions }: RevisionCompanionProps) {
  const [selectedSubtaskId, setSelectedSubtaskId] = useState(subtasks[0]?.id ?? "");
  const [mode, setMode] = useState<RevisionModeId>("quick_refresh");
  const [sessionList, setSessionList] = useState(sessions);
  const [activeSession, setActiveSession] = useState<RevisionSession | null>(
    sessions[0] ?? null,
  );
  const [draft, setDraft] = useState("");
  const [summaryDraft, setSummaryDraft] = useState(activeSession?.summary ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const selectedSubtask = useMemo(
    () => subtasks.find((subtask) => subtask.id === selectedSubtaskId) ?? subtasks[0],
    [selectedSubtaskId, subtasks],
  );

  const latestAssistant = useMemo(
    () => [...(activeSession?.messages ?? [])].reverse().find((message) => message.role === "assistant"),
    [activeSession],
  );

  const latestUserAnswer = useMemo(
    () => [...(activeSession?.messages ?? [])].reverse().find((message) => message.role === "user"),
    [activeSession],
  );

  const diagnosis = activeSession?.summary?.trim()
    ? activeSession.summary
    : selectedSubtask
      ? `${selectedSubtask.title} is ${selectedSubtask.progress}% stable. Kairos will repair the weakest idea first, then ask for proof.`
      : "Pick a subtask with notes so Kairos can diagnose the next revision target.";

  const weakConcepts =
    activeSession?.conceptTags.length || selectedSubtask
      ? activeSession?.conceptTags.length
        ? activeSession.conceptTags
        : [selectedSubtask?.title ?? "Core idea"]
      : [];

  const analogy =
    activeSession?.analogiesUsed[0] ??
    "Think of revision like tuning an instrument: first find the note that sounds off, then play it clearly under pressure.";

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

  function startSession() {
    if (!selectedSubtaskId) {
      setError("Create a subtask with notes first.");
      return;
    }

    run(async () => {
      const data = (await api("/api/revision/sessions", {
        method: "POST",
        body: JSON.stringify({ subtaskId: selectedSubtaskId, mode }),
      })) as { session: RevisionSession };
      setActiveSession(data.session);
      setSummaryDraft(data.session.summary ?? "");
      setSessionList((current) => [data.session, ...current]);
    });
  }

  function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeSession || !draft.trim()) return;

    const message = draft;
    setDraft("");
    run(async () => {
      const data = (await api(`/api/revision/sessions/${activeSession.id}/messages`, {
        method: "POST",
        body: JSON.stringify({ message }),
      })) as { session: RevisionSession };
      setActiveSession(data.session);
      setSummaryDraft(data.session.summary ?? "");
    });
  }

  function saveSummary() {
    if (!activeSession || !summaryDraft.trim()) return;
    run(async () => {
      await api(`/api/revision/sessions/${activeSession.id}/summary`, {
        method: "PATCH",
        body: JSON.stringify({ summary: summaryDraft }),
      });
    });
  }

  return (
    <div
      className="learnos-panel overflow-hidden p-4 text-foreground sm:p-5"
      style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}
    >
      <div className="pointer-events-none absolute left-[-8rem] top-[-10rem] size-[28rem] rounded-full bg-ai/10 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-12rem] right-[-10rem] size-[30rem] rounded-full bg-revision/10 blur-[120px]" />

      <div className="relative z-10 grid gap-4 2xl:grid-cols-[20rem_minmax(0,1fr)]">
        
        {/* Left Side: Diagnostics and Targets */}
        <aside className="space-y-4">
          <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
            <div className="flex items-center gap-3">
              <div className="grid size-10 shrink-0 place-items-center rounded-2xl border border-ai/25 bg-ai/10 text-ai shadow-[0_0_18px_rgb(168_85_247_/_0.18)]">
                <Brain className="size-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.26em] text-ai">AI mentor</p>
                <h2 className="truncate text-lg font-semibold tracking-tight text-foreground">Mentor console</h2>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              Focused guidance for one weak idea at a time. No generic chat drift.
            </p>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
            <PanelLabel icon={<Target className="size-4 text-revision" />} title="Revision target" />
            <select
              className="mt-3 h-11 w-full rounded-2xl border border-white/10 bg-black/25 px-3 text-xs text-foreground outline-none transition focus:border-ai/40 focus:bg-white/[0.04]"
              onChange={(event) => setSelectedSubtaskId(event.target.value)}
              value={selectedSubtaskId}
            >
              {subtasks.length === 0 ? (
                <option value="" className="bg-[#0b1329]">No subtasks available</option>
              ) : (
                subtasks.map((subtask) => (
                  <option key={subtask.id} value={subtask.id} className="bg-[#0b1329]">
                    {subtask.goalTitle} / {subtask.title}
                  </option>
                ))
              )}
            </select>

            <div className="mt-4 grid gap-2.5">
              {Object.entries(revisionModeMeta).map(([key, item]) => (
                <button
                  className={cn(
                    "rounded-2xl border p-3 text-left transition duration-200 active:scale-[0.98]",
                    mode === key
                      ? "border-ai/40 bg-ai/10 shadow-[0_0_20px_rgb(168_85_247_/_0.14)]"
                      : "border-white/10 bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.05]",
                  )}
                  key={key}
                  onClick={() => setMode(key as RevisionModeId)}
                  type="button"
                >
                  <span className="block text-xs font-semibold text-foreground">{item.label}</span>
                  <span className="mt-1 block text-[10px] font-medium text-muted-foreground">{item.duration}</span>
                </button>
              ))}
            </div>

            <Button
              className="mt-4 h-11 w-full rounded-2xl font-semibold shadow-[0_0_24px_rgb(168_85_247_/_0.22)]"
              disabled={isPending}
              onClick={startSession}
              variant="ai"
            >
              <Sparkles className="size-4 fill-ai-foreground" />
              Start Mentor Flow
            </Button>
          </section>

          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
            <PanelLabel icon={<History className="size-4 text-ai" />} title="Revision history" />
            <div className="mt-3 max-h-[13rem] space-y-2 overflow-y-auto pr-1 learnos-scrollbar">
              {sessionList.length === 0 ? (
                <EmptyLine>No sessions recorded yet.</EmptyLine>
              ) : (
                sessionList.slice(0, 5).map((item) => (
                  <button
                    className={cn(
                      "w-full rounded-2xl border p-3 text-left transition duration-150 active:scale-[0.99]",
                      activeSession?.id === item.id
                        ? "border-ai/35 bg-ai/10"
                        : "border-white/10 bg-white/[0.02] hover:bg-white/[0.05]",
                    )}
                    key={item.id}
                    onClick={() => {
                      setActiveSession(item);
                      setSummaryDraft(item.summary ?? "");
                    }}
                    type="button"
                  >
                    <span className="line-clamp-1 text-xs font-semibold text-foreground">{item.subtask.title}</span>
                    <span className="mt-1 block text-[10px] font-medium text-muted-foreground">
                      {revisionModeMeta[item.mode].label}
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>
        </aside>

        {/* Center Panel: Active Recall Workspace */}
        <main className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-white/10 bg-white/[0.035] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="flex flex-wrap items-center gap-1 text-[9px] font-bold uppercase tracking-[0.22em] text-muted-foreground">
                  <span>Diagnose</span>
                  <span className="text-ai/60">&rarr;</span>
                  <span>Explain</span>
                  <span className="text-ai/60">&rarr;</span>
                  <span>Recall</span>
                  <span className="text-ai/60">&rarr;</span>
                  <span>Correct</span>
                </p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
                  {activeSession ? activeSession.subtask.title : "Start with one weak idea"}
                </h2>
                <p className="mt-2 max-w-2xl text-xs leading-5 text-muted-foreground">
                  Kairos revision stays high-density. No massive transcripts or academic text walls. Just direct, bite-sized feedback to lock in insights.
                </p>
              </div>
              <div className="self-start rounded-full border border-ai/25 bg-ai/10 px-3 py-1.5 text-xs font-bold text-ai shadow-[0_0_15px_rgb(168_85_247_/_0.12)]">
                {activeSession ? revisionModeMeta[activeSession.mode].label : revisionModeMeta[mode].label}
              </div>
            </div>

            {error ? (
              <div className="mt-4 rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                <p className="font-bold">Mentor paused</p>
                <p className="mt-1 text-destructive/80 leading-relaxed">
                  Your current revision state remains intact. Try submitting again.
                </p>
              </div>
            ) : null}
          </section>

          {/* AI Explanation & Concept Analogy cards */}
          <section className="grid gap-4 xl:grid-cols-2">
            <MentorCard
              icon={<WandSparkles className="size-4 text-ai shadow-inner" />}
              kicker="Revision diagnosis"
              title="Target concept unstable state"
            >
              <p className="text-xs leading-relaxed text-white/60">{diagnosis}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {weakConcepts.length === 0 ? (
                  <Tag>Waiting for analysis</Tag>
                ) : (
                  weakConcepts.slice(0, 4).map((tag) => <Tag key={tag}>#{tag}</Tag>)
                )}
              </div>
            </MentorCard>

            <MentorCard
              icon={<Lightbulb className="size-4 text-warning" />}
              kicker="Active analogy first"
              title="Concept grounding visualization"
            >
              <p className="text-xs leading-relaxed text-white/60">{analogy}</p>
              <div className="mt-4 rounded-xl border border-white/5 bg-[#050b18]/60 p-3.5 shadow-inner">
                <p className="text-[9px] font-bold uppercase tracking-widest text-white/30">
                  AI Grounded insight
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-white/80">
                  {latestAssistant?.content ??
                    "Start a mentor flow. The engine will distill the concept into beautiful analogies grounded directly in your study notes."}
                </p>
              </div>
            </MentorCard>
          </section>

          {/* Interactive recall box */}
          <section className="rounded-2xl border border-ai/20 bg-ai/[0.035] p-4 shadow-[0_0_40px_rgb(168_85_247_/_0.06)] backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <PanelLabel icon={<MessageSquareText className="size-4 text-ai" />} title="Recall check" />
                <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
                  {latestAssistant?.recallQuestion ?? "What is the core working mechanic here?"}
                </h3>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  Draft the answer in your own words. Focus on core mechanics. Kairos is here to point out minor conceptual blind spots, not issue complex exams.
                </p>
              </div>
              <div className="self-start rounded-full border border-white/10 bg-black/25 px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-muted-foreground">
                Recall check
              </div>
            </div>

            <form className="mt-5 grid gap-3" onSubmit={sendMessage}>
              <textarea
                className="min-h-28 w-full resize-none rounded-2xl border border-white/10 bg-black/25 p-4 text-sm text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-ai/40 focus:bg-white/[0.04] focus:ring-4 focus:ring-ai/10"
                disabled={!activeSession || isPending}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Answer in plain terms as if explaining to a peer..."
                value={draft}
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  {latestUserAnswer
                    ? "Revision answer processed. Submit again to correct discrepancies."
                    : "No recall attempts recorded for this concept."}
                </p>
                <Button
                  className="h-10 rounded-2xl font-semibold shadow-[0_0_15px_rgb(255_255_255_/_0.12)]"
                  disabled={!activeSession || isPending}
                  type="submit"
                >
                  <Send className="size-4" />
                  Submit recall answer
                </Button>
              </div>
            </form>
          </section>
        </main>

        {/* Right Side: Memory Commits & telemetries */}
        <aside className="grid gap-4 2xl:col-span-2 2xl:grid-cols-3">
          <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
            <PanelLabel icon={<CheckCircle2 className="size-4 text-focus" />} title="AI evaluation feedback" />
            <div className="mt-3 rounded-2xl border border-white/10 bg-black/25 p-4 shadow-inner">
              <p className="text-xs leading-5 text-muted-foreground">
                {latestAssistant
                  ? "Analysis completed. Review the active grounded insights panel above to see what was refined in your recall answer."
                  : "Submit a recall check. The evaluation matrix will highlight precise memory gaps here."}
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-challenge/25 bg-challenge/10 p-4 shadow-[0_0_25px_rgb(249_115_22_/_0.06)] backdrop-blur-xl">
            <PanelLabel icon={<Target className="size-4 text-challenge" />} title="Arena application" />
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">Challenge arena test</h3>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Once you&apos;ve cleared the recall threshold, enter the Challenge Arena to prove your understanding against randomized challenge variants.
            </p>
            <Button className="mt-4 h-10 w-full rounded-2xl border border-challenge/30 bg-challenge text-challenge-foreground hover:bg-challenge/90" variant="challenge">
              Enter Challenge Arena
              <ArrowRight className="size-4" />
            </Button>
          </section>

          {activeSession ? (
            <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] backdrop-blur-xl">
              <PanelLabel icon={<Sparkles className="size-4 text-revision" />} title="Revision memories" />
              <textarea
                className="mt-3 min-h-32 w-full resize-none rounded-2xl border border-white/10 bg-black/25 p-3 text-xs text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-focus/40 focus:bg-white/[0.04]"
                onChange={(event) => setSummaryDraft(event.target.value)}
                placeholder="Commit the final explanation structure to memory..."
                value={summaryDraft}
              />
              <Button
                className="mt-3 h-10 w-full rounded-2xl font-semibold"
                disabled={isPending}
                onClick={saveSummary}
                variant="secondary"
              >
                Commit to Memory
              </Button>
            </section>
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function PanelLabel({ icon, title }: { icon: ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2">
      {icon}
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
        {title}
      </p>
    </div>
  );
}

function MentorCard({
  children,
  icon,
  kicker,
  title,
}: {
  children: ReactNode;
  icon: ReactNode;
  kicker: string;
  title: string;
}) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 shadow-sm transition duration-300 hover:border-white/20 hover:bg-white/[0.05]">
      <div className="flex items-center gap-2">
        {icon}
        <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-muted-foreground">{kicker}</p>
      </div>
      <h3 className="mt-3 text-sm font-semibold tracking-tight text-foreground">{title}</h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-ai/20 bg-ai/5 px-2.5 py-1 text-[10px] font-bold text-ai">
      {children}
    </span>
  );
}

function EmptyLine({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/10 bg-black/25 p-4 text-center text-xs italic text-muted-foreground">
      {children}
    </div>
  );
}
