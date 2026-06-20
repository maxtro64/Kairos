"use client";

import { FormEvent, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  Dumbbell,
  Flame,
  Gauge,
  History,
  RotateCcw,
  Send,
  Shield,
  Sparkles,
  Swords,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { completeMissionStep } from "@/features/mission/client";
import type {
  ChallengeStatus,
  ChallengeType,
  LearningStatus,
  MasteryBelt,
} from "@/generated/prisma/client";
import { beltMeta, challengeTypeMeta, challengeTypes } from "@/features/challenges/types";
import { cn } from "@/lib/utils";

type SubtaskOption = {
  id: string;
  title: string;
  status: LearningStatus;
  progress: number;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
  belt: MasteryBelt;
};

type ChallengeItem = {
  id: string;
  type: ChallengeType;
  status: ChallengeStatus;
  prompt: string;
  score: number | null;
  passed: boolean | null;
  feedback: string | null;
  failedAreas: string[];
  revisionSuggestion: string | null;
  beltBefore: MasteryBelt;
  beltAfter: MasteryBelt;
  subtask: { title: string };
};

type ChallengeArenaProps = {
  subtasks: SubtaskOption[];
  challenges: ChallengeItem[];
};

const extraChallengeTypes = [
  {
    label: "Retention",
    description: "Delayed proof after time has passed.",
    disabled: true,
  },
];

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

export function ChallengeArena({ challenges, subtasks }: ChallengeArenaProps) {
  const searchParams = useSearchParams();
  const contextSubtaskId = searchParams.get("subtaskId");
  const contextChallengeId = searchParams.get("challengeId");
  const initialSubtaskId =
    contextSubtaskId && subtasks.some((subtask) => subtask.id === contextSubtaskId)
      ? contextSubtaskId
      : subtasks[0]?.id ?? "";
  const initialChallenge =
    (contextChallengeId
      ? challenges.find((challenge) => challenge.id === contextChallengeId)
      : null) ?? challenges[0] ?? null;
  const [subtaskList, setSubtaskList] = useState(subtasks);
  const [challengeList, setChallengeList] = useState(challenges);
  const [selectedSubtaskId, setSelectedSubtaskId] = useState(initialSubtaskId);
  const [type, setType] = useState<ChallengeType>("recall");
  const [activeChallenge, setActiveChallenge] = useState<ChallengeItem | null>(initialChallenge);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [activeTab, setActiveTab] = useState<"recommended" | "attempted" | "create">("recommended");
  const completedMissionStepsRef = useRef(new Set<string>());

  const selectedSubtask = subtaskList.find((item) => item.id === selectedSubtaskId);
  const arenaStats = useMemo(() => {
    const passed = challengeList.filter((challenge) => challenge.passed).length;
    const failed = challengeList.filter((challenge) => challenge.passed === false).length;
    const avgScore = challengeList.length
      ? Math.round(
          challengeList.reduce((sum, challenge) => sum + (challenge.score ?? 0), 0) /
            challengeList.length,
        )
      : 0;
    return { passed, failed, avgScore };
  }, [challengeList]);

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

  async function refresh() {
    const data = (await api("/api/challenges")) as {
      subtasks: SubtaskOption[];
      challenges: ChallengeItem[];
    };
    setSubtaskList(data.subtasks);
    setChallengeList(data.challenges);
    if (contextSubtaskId && data.subtasks.some((subtask) => subtask.id === contextSubtaskId)) {
      setSelectedSubtaskId(contextSubtaskId);
    }
    if (!contextChallengeId) return;
    const challenge = data.challenges.find((item) => item.id === contextChallengeId);
    if (challenge) setActiveChallenge(challenge);
  }

  function generate(challengeType = type) {
    if (!selectedSubtaskId) {
      setError("Create a subtask with notes and sessions first.");
      return;
    }

    run(async () => {
      const data = (await api("/api/challenges", {
        method: "POST",
        body: JSON.stringify({ subtaskId: selectedSubtaskId, type: challengeType }),
      })) as { challenge: ChallengeItem };
      setActiveChallenge(data.challenge);
      setChallengeList((current) => [data.challenge, ...current]);
      setAnswer("");
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeChallenge || !answer.trim()) return;

    run(async () => {
      const data = (await api(`/api/challenges/${activeChallenge.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ answer }),
      })) as { challenge: ChallengeItem };
      setActiveChallenge(data.challenge);
      const missionStepId = `challenge:${activeChallenge.id}`;
      if (!completedMissionStepsRef.current.has(missionStepId)) {
        try {
          completedMissionStepsRef.current.add(missionStepId);
          await completeMissionStep(missionStepId);
        } catch (caught) {
          completedMissionStepsRef.current.delete(missionStepId);
          setError(caught instanceof Error ? caught.message : "Challenge saved, but mission progress did not update.");
        }
      }
      await refresh();
    });
  }

  return (
    <div className="learnos-panel p-5 text-foreground sm:p-6" style={{ "--learnos-glow": "var(--challenge)" } as React.CSSProperties}>
      {/* High-tech cosmic background glows */}
      <div className="pointer-events-none absolute right-[-10rem] top-[-12rem] size-[32rem] rounded-full bg-challenge/10 blur-[120px] animate-pulse" />
      <div className="pointer-events-none absolute bottom-[-14rem] left-[-10rem] size-[34rem] rounded-full bg-ai/10 blur-[130px] animate-pulse" />

      <div className="relative grid gap-5 xl:grid-cols-[360px_1fr]">
        
        {/* Left Side: Stats and Target Selection */}
        <aside className="space-y-4">
          <ArenaPanel>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-challenge flex items-center gap-1">
                  <span className="size-1.5 rounded-full bg-challenge animate-ping" />
                  Challenge Arena
                </p>
                <h1 className="mt-2 text-2xl font-extrabold tracking-tight">
                  Prove it, don&apos;t claim it.
                </h1>
                <p className="mt-2 text-xs leading-relaxed text-white/50">
                  Mastery credentials only shift when your submitted reasoning creates unforgeable proof.
                </p>
              </div>
              <span className="grid size-11 place-items-center rounded-xl border border-challenge/30 bg-challenge/10 text-challenge shadow-[0_0_20px_rgba(249,115,22,0.2)] shrink-0">
                <Flame className="size-5" />
              </span>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2">
              <ArenaMetric label="Passed" value={String(arenaStats.passed)} />
              <ArenaMetric label="Retries" value={String(arenaStats.failed)} />
              <ArenaMetric label="Avg" value={`${arenaStats.avgScore}%`} />
            </div>
          </ArenaPanel>

          <ArenaPanel>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40">
              <Shield className="size-4 text-challenge" />
              Select training target
            </div>
            <select
              className="h-11 w-full rounded-xl border border-white/10 bg-[#050b18]/60 px-3 text-xs text-white/80 outline-none transition focus:border-challenge/50 cursor-pointer focus:bg-white/[0.04]"
              onChange={(event) => setSelectedSubtaskId(event.target.value)}
              value={selectedSubtaskId}
            >
              {subtaskList.length === 0 ? (
                <option value="" className="bg-[#0b1329]">No subtasks available</option>
              ) : (
                subtaskList.map((subtask) => (
                  <option key={subtask.id} value={subtask.id} className="bg-[#0b1329]">
                    {subtask.goalTitle} / {subtask.title}
                  </option>
                ))
              )}
            </select>

            {selectedSubtask ? (
              <div className="mt-4 rounded-xl border border-white/5 bg-white/[0.01] p-3.5 shadow-inner">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-medium text-white/45">Current level status</span>
                  <span className="text-xs font-bold text-challenge">
                    {beltMeta[selectedSubtask.belt].label}
                  </span>
                </div>
                <Progress className="mt-3 h-1.5 bg-white/5 rounded-full overflow-hidden border border-white/5" value={selectedSubtask.progress} />
                <p className="mt-2.5 text-[10px] leading-relaxed text-white/40 italic">
                  &ldquo;{beltMeta[selectedSubtask.belt].description}&rdquo;
                </p>
              </div>
            ) : null}
          </ArenaPanel>

          <ArenaPanel>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40">
              <Dumbbell className="size-4 text-challenge" />
              Challenge types
            </div>
            <div className="grid gap-2.5">
              {challengeTypes.map((item) => (
                <ChallengeTypeButton
                  active={type === item}
                  description={challengeTypeMeta[item].description}
                  key={item}
                  label={challengeTypeMeta[item].label}
                  onClick={() => setType(item)}
                />
              ))}
              {extraChallengeTypes.map((item) => (
                <button
                  className="rounded-xl border border-white/5 bg-white/[0.005] p-3 text-left opacity-35 cursor-not-allowed"
                  disabled
                  key={item.label}
                  type="button"
                >
                  <span className="block text-xs font-bold text-white/70">{item.label}</span>
                  <span className="mt-1 block text-[10px] text-white/40 font-medium">{item.description}</span>
                </button>
              ))}
            </div>
            <Button
              className="mt-4 w-full rounded-xl font-bold shadow-[0_0_20px_rgba(249,115,22,0.25)] transition duration-200 active:scale-95"
              disabled={isPending}
              onClick={() => generate()}
              variant="challenge"
            >
              <Dumbbell className="size-4 fill-challenge-foreground" />
              Generate Challenge
            </Button>
          </ArenaPanel>
        </aside>

        {/* Right Side: Active Trials and Battle Floor */}
        <main className="grid gap-4 xl:grid-rows-[auto_1fr]">
          <div className="flex w-full flex-wrap gap-2 rounded-xl border border-white/5 bg-black/40 p-1.5 sm:w-fit">
            {(["recommended", "attempted", "create"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setActiveTab(t)}
                className={`min-h-10 flex-1 rounded-lg px-4 py-2 text-xs font-bold capitalize transition-all sm:flex-none ${
                  activeTab === t
                    ? "bg-[#f97316] text-white shadow-[0_0_12px_rgba(249,115,22,0.3)]"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <section className="grid gap-4 md:grid-cols-3">
            <ArenaPanel className="md:col-span-2">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.24em] text-white/35 flex items-center gap-1.5">
                    <span className="size-1 bg-challenge rounded-full animate-ping" />
                    Active proof trial cockpit
                  </p>
                  <h2 className="mt-2 text-xl font-extrabold tracking-tight">
                    {activeChallenge
                      ? challengeTypeMeta[activeChallenge.type].label
                      : "No active trial challenge"}
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    {activeChallenge
                      ? `Target: ${activeChallenge.subtask.title}`
                      : "Initiate challenge generation to unlock interactive trial deck."}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 self-start sm:self-center">
                  <StatusBadge tone="challenge">Difficulty Medium</StatusBadge>
                  <StatusBadge tone="ai">Proof verification</StatusBadge>
                </div>
              </div>
            </ArenaPanel>

            <ArenaPanel>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/35">
                    Belt level pathway
                  </p>
                  <p className="mt-1.5 text-sm font-bold text-white/90">
                    {activeChallenge
                      ? `${beltMeta[activeChallenge.beltBefore].label} -> ${
                          beltMeta[activeChallenge.beltAfter].label
                        }`
                      : "White -> Orange"}
                  </p>
                </div>
                <Trophy className="size-7 text-challenge shadow-inner" />
              </div>
              
              {/* mastery belt track slider indicator */}
              <div className="mt-4 flex gap-1 bg-[#050b18]/60 p-1 rounded-full border border-white/5">
                {["white", "yellow", "orange", "green", "blue", "purple", "red", "black"].map(
                  (belt, idx) => (
                    <span
                      className={cn(
                        "h-2 flex-1 rounded-full bg-white/5 transition duration-500",
                        idx === 0 && "bg-white shadow-[0_0_8px_white]",
                        idx === 1 && "bg-yellow-400 shadow-[0_0_8px_rgba(250,204,21,0.5)]",
                        idx === 2 && "bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)]",
                        idx === 3 && "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]",
                        idx === 4 && "bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]",
                        idx === 5 && "bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]",
                        idx === 6 && "bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]",
                        idx === 7 && "bg-stone-900 border border-white/10"
                      )}
                      key={belt}
                      title={belt}
                    />
                  ),
                )}
              </div>
            </ArenaPanel>
          </section>

          <section className="grid gap-4 xl:grid-cols-[1fr_320px]">
            <ArenaPanel className="min-h-[560px] flex flex-col justify-between p-5">
              <div>
                {error ? (
                  <p className="mb-4 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive text-center">
                    {error}
                  </p>
                ) : null}

                {!activeChallenge ? (
                  <div className="grid min-h-[440px] place-items-center text-center">
                    <div className="max-w-md">
                      <Swords className="mx-auto size-12 text-challenge animate-pulse" />
                      <h2 className="mt-4 text-xl font-bold tracking-tight">Training deck is waiting</h2>
                      <p className="mt-2 text-xs leading-relaxed text-white/40">
                        Pick a roadmap subtask and desired challenge category. Kairos will evaluate your historical sessions and construct a customized adversarial test prompt.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Prompt Box */}
                    <div className="rounded-xl border border-challenge/30 bg-challenge/[0.03] p-5 shadow-[inset_0_1px_0_rgba(249,115,22,0.08)]">
                      <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-challenge">
                        <Shield className="size-4" />
                        Arena battle prompt
                      </div>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-white/85 font-medium">
                        {activeChallenge.prompt}
                      </p>
                    </div>

                    {activeChallenge.status === "generated" ? (
                      <form className="space-y-3.5" onSubmit={submit}>
                        <textarea
                          className="w-full min-h-44 p-3.5 border border-white/10 bg-[#050b18]/60 text-white placeholder:text-white/20 text-xs rounded-xl focus:border-challenge/30 focus:bg-white/[0.02] outline-none"
                          onChange={(event) => setAnswer(event.target.value)}
                          placeholder="Craft your unforgeable proof. Ground your logic, outline critical boundary failures, and describe how your mechanism guarantees stability..."
                          value={answer}
                        />
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <p className="text-[10px] text-white/40 font-medium">
                            Premium submissions contain robust mechanism description, concrete samples, and limitations.
                          </p>
                          <Button 
                            className="h-10 rounded-xl font-bold shadow-[0_0_15px_rgba(249,115,22,0.2)] transition duration-200 active:scale-95 self-end shrink-0" 
                            disabled={isPending} 
                            type="submit" 
                            variant="challenge"
                          >
                            <Send className="size-4" />
                            Submit proof
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <EvaluationPanel challenge={activeChallenge} onRetry={() => generate(activeChallenge.type)} />
                    )}
                  </div>
                )}
              </div>
            </ArenaPanel>

            <aside className="space-y-4">
              <ArenaPanel>
                <div className="mb-3.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40">
                  <Gauge className="size-4 text-challenge" />
                  Confidence indicators
                </div>
                <ConfidenceRow label="Evidence quality" value={activeChallenge?.score ?? 0} />
                <ConfidenceRow label="Concept clarity" value={activeChallenge?.passed ? 84 : 32} />
                <ConfidenceRow label="Verification readiness" value={activeChallenge?.passed ? 20 : 72} />
              </ArenaPanel>

              <ArenaPanel>
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40">
                  <History className="size-4 text-challenge" />
                  Challenge logs
                </div>
                <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                  {challengeList.length === 0 ? (
                    <p className="text-xs text-white/30 italic text-center py-4">No logged trials yet.</p>
                  ) : (
                    challengeList.slice(0, 7).map((challenge) => (
                      <button
                        className={cn(
                          "w-full rounded-xl border p-3 text-left transition duration-150 active:scale-[0.99]",
                          activeChallenge?.id === challenge.id
                            ? "border-challenge bg-challenge/15"
                            : "border-white/5 bg-white/[0.01] hover:bg-white/[0.03]",
                        )}
                        key={challenge.id}
                        onClick={() => setActiveChallenge(challenge)}
                        type="button"
                      >
                        <span className="block text-xs font-bold text-white/90">
                          {challengeTypeMeta[challenge.type].label}
                        </span>
                        <span className="mt-1 block text-[10px] text-white/40 font-medium">
                          {challenge.subtask.title} / {challenge.score ?? "-"}%
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </ArenaPanel>
            </aside>
          </section>
        </main>
      </div>
    </div>
  );
}

function ArenaPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-white/5 bg-white/[0.015] p-5 text-white shadow-[var(--shadow-panel)] backdrop-blur-2xl transition duration-300 hover:border-white/10 hover:bg-white/[0.025]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function ArenaMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/5 bg-white/[0.01] p-3 shadow-inner">
      <p className="text-[9px] font-bold uppercase tracking-widest text-white/35">{label}</p>
      <p className="mt-1 text-base font-extrabold text-white/90">{value}</p>
    </div>
  );
}

function ChallengeTypeButton({
  active,
  description,
  label,
  onClick,
}: {
  active: boolean;
  description: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className={cn(
        "rounded-xl border p-3 text-left transition duration-200 active:scale-[0.98]",
        active 
          ? "border-challenge bg-challenge/10 shadow-[0_0_15px_rgba(249,115,22,0.15)]" 
          : "border-white/5 bg-white/[0.01] hover:border-white/15 hover:bg-white/[0.03]",
      )}
      onClick={onClick}
      type="button"
    >
      <span className="block text-xs font-bold text-white/95">{label}</span>
      <span className="mt-1 block text-[10px] text-white/40 font-medium">{description}</span>
    </button>
  );
}

function StatusBadge({
  children,
  tone,
}: {
  children: React.ReactNode;
  tone: "ai" | "challenge";
}) {
  return (
    <span
      className={cn(
        "rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-tight whitespace-nowrap",
        tone === "challenge"
          ? "border-challenge/25 bg-challenge/10 text-challenge"
          : "border-ai/25 bg-ai/10 text-ai",
      )}
    >
      {children}
    </span>
  );
}

function EvaluationPanel({
  challenge,
  onRetry,
}: {
  challenge: ChallengeItem;
  onRetry: () => void;
}) {
  return (
    <div className="space-y-4">
      <div
        className={cn(
          "rounded-xl border p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.02)]",
          challenge.passed
            ? "border-focus/25 bg-focus/10 shadow-[0_0_25px_rgba(5,150,105,0.1)]"
            : "border-destructive/25 bg-destructive/10 shadow-[0_0_25px_rgba(239,68,68,0.1)]",
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[0.22em] text-white/30">
              AI verification analysis
            </p>
            <h3 className="mt-1.5 text-xl font-extrabold tracking-tight">
              {challenge.passed ? "Proof accepted" : "Proof inadequate"}
            </h3>
            <p className="mt-1 text-xs text-white/40 font-medium">
              Score {challenge.score ?? 0}% / level {beltMeta[challenge.beltBefore].label} &rarr;{" "}
              {beltMeta[challenge.beltAfter].label}
            </p>
          </div>
          {challenge.passed ? (
            <Trophy className="size-8 text-focus shrink-0" />
          ) : (
            <AlertTriangle className="size-8 text-destructive shrink-0" />
          )}
        </div>
        <p className="mt-4 text-xs leading-relaxed text-white/70 whitespace-pre-wrap">{challenge.feedback}</p>
      </div>

      {challenge.failedAreas.length > 0 ? (
        <div className="rounded-xl border border-white/5 bg-white/[0.015] p-4 shadow-sm">
          <p className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/40">
            <Brain className="size-4 text-ai" />
            Unstable areas exposed
          </p>
          <div className="flex flex-wrap gap-1.5">
            {challenge.failedAreas.map((area) => (
              <span
                className="rounded-full border border-destructive/25 bg-destructive/5 px-2.5 py-0.5 text-[10px] font-bold text-destructive"
                key={area}
              >
                {area}
              </span>
            ))}
          </div>
        </div>
      ) : null}

      {challenge.revisionSuggestion ? (
        <div className="rounded-xl border border-ai/20 bg-ai/[0.02] p-4 shadow-[0_0_20px_rgba(168,85,247,0.05)]">
          <p className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ai">
            <Sparkles className="size-4" />
            Remedial revision guidance
          </p>
          <p className="text-xs leading-relaxed text-white/60">{challenge.revisionSuggestion}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button asChild className="font-bold" variant="ai">
              <Link href="/revision">
                Open Revision Room
                <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button className="font-bold transition duration-200 active:scale-95" onClick={onRetry} type="button" variant="secondary">
              <RotateCcw className="size-4" />
              Retry same type
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function ConfidenceRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="mb-3 last:mb-0">
      <div className="mb-1 flex justify-between text-[10px] font-medium text-white/40">
        <span>{label}</span>
        <span>{value}%</span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/5 border border-white/5">
        <div className="h-full rounded-full bg-challenge shadow-[0_0_8px_rgba(249,115,22,0.4)]" style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
