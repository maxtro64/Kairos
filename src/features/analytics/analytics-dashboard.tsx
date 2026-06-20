"use client";

import { useState, useTransition } from "react";
import {
  ArrowUpRight,
  Clock,
  Gauge,
  RefreshCw,
  Shield,
  Sparkles,
  TrendingUp,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { beltMeta } from "@/features/challenges/types";
import type { MasteryBelt } from "@/generated/prisma/client";
import { cn } from "@/lib/utils";

type ConceptMetric = {
  id: string;
  title: string;
  hierarchy: string;
  status: string;
  progress: number;
  understandingScore: number;
  health: "green" | "yellow" | "orange" | "red";
  risk: "Low" | "Medium" | "High";
  confidenceScore: number;
  retentionScore: number;
  challengeSuccessRate: number;
  revisionCompletionRate: number;
  challengeFailureRate: number;
  weakAreaRecurrence: number;
  belt: MasteryBelt;
  hoursInvested: number;
  quality: number | null;
  latestBefore: number | null;
  latestAfter: number | null;
  latestDelta: number | null;
  effortVsProgress: number | null;
  revisionDue: boolean;
};

type AnalyticsDashboardProps = {
  data: {
    summary: {
      understandingScore: number;
      confidenceScore: number;
      retentionScore: number;
      conceptHealth: { green: number; yellow: number; orange: number; red: number };
      focusTimeHours: number;
      focusConsistency: number;
      challengeSuccess: number;
      revisionCompletion: number;
      masteryProgress: number;
    };
    concepts: ConceptMetric[];
    understandingGrowth: Array<{
      label: string;
      before: number;
      after: number;
      delta: number;
    }>;
    studyHours: ConceptMetric[];
    qualityTrend: Array<{ label: string; quality: number }>;
    beltDistribution: Array<{ belt: MasteryBelt; count: number }>;
    weakConcepts: ConceptMetric[];
    flaggedConcepts: ConceptMetric[];
    revisionDueItems: ConceptMetric[];
    weakConceptDetector: Array<{
      concept: string;
      severity: number;
      reason: string;
      recommendation: string;
    }>;
    revisionNeeds: Array<{
      concept: string;
      priority: number;
      reason: string;
      recommendedAction: string;
    }>;
    knowledgeRadar: {
      strong: ConceptMetric[];
      weak: ConceptMetric[];
      decaying: ConceptMetric[];
      growing: ConceptMetric[];
    };
  };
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

export function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const [selectedSubtaskId, setSelectedSubtaskId] = useState(data.concepts[0]?.id ?? "");
  const [before, setBefore] = useState(2);
  const [after, setAfter] = useState(8);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const totalHours = data.concepts.reduce(
    (sum, concept) => sum + concept.hoursInvested,
    0,
  );
  const retentionScore = data.summary.retentionScore;
  const confidenceEvolution = data.understandingGrowth.map((item) => item.after);
  const hasAnalyticsData =
    data.concepts.length > 0 ||
    data.summary.focusTimeHours > 0 ||
    data.understandingGrowth.length > 0;

  function recordRating() {
    if (!selectedSubtaskId) return;
    setError(null);
    startTransition(async () => {
      try {
        await api("/api/analytics/understanding", {
          method: "POST",
          body: JSON.stringify({ subtaskId: selectedSubtaskId, before, after }),
        });
        window.location.reload();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--focus)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-12rem] top-[-10rem] size-[34rem] rounded-full bg-ai/18 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-focus/12 blur-[130px]" />

      <div className="relative space-y-4">
        {!hasAnalyticsData ? (
          <AnalyticsPanel className="p-6 text-center">
            <Sparkles className="mx-auto size-8 text-ai" />
            <h2 className="mt-3 text-2xl font-semibold">No learning intelligence yet</h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Start a focus session, write notes, complete a challenge, or finish a revision.
              Kairos will build analytics from real evidence only.
            </p>
          </AnalyticsPanel>
        ) : null}
        <section className="grid gap-4 xl:grid-cols-[1fr_360px]">
          <AnalyticsPanel className="p-5 sm:p-6">
            <p className="text-[10px] uppercase tracking-[0.24em] text-ai">
              Mastery story
            </p>
              <h1 className="mt-3 max-w-4xl text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
              You are not just studying. You are becoming clearer.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-muted-foreground">
              Kairos tracks understanding growth, retention risk, challenge proof, and
              weak concepts so tomorrow starts with the right thing.
            </p>
          </AnalyticsPanel>

          <AnalyticsPanel>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-subtle-foreground">
                  Understanding delta
                </p>
                <h2 className="mt-2 text-4xl font-semibold text-focus">
                  {data.summary.understandingScore}%
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Evidence-weighted understanding score.
                </p>
              </div>
              <TrendingUp className="size-8 text-focus" />
            </div>
          </AnalyticsPanel>
        </section>

        <section className="grid gap-4 md:grid-cols-4">
          <MetricCard icon={Clock} label="Focus time" value={`${data.summary.focusTimeHours || Math.round(totalHours * 10) / 10}h`} tone="revision" />
          <MetricCard icon={Gauge} label="Confidence" value={`${data.summary.confidenceScore}%`} tone="focus" />
          <MetricCard icon={RefreshCw} label="Challenge success" value={`${data.summary.challengeSuccess}%`} tone="challenge" />
          <MetricCard icon={Shield} label="Retention score" value={`${retentionScore}%`} tone="ai" />
        </section>

        <section className="grid gap-4 xl:grid-cols-[0.9fr_1.1fr]">
          <AnalyticsPanel>
            <PanelTitle icon={<Gauge className="size-4 text-ai" />} title="Learning radar" />
            <RadarChart
              axes={[
                { label: "Understanding", value: data.summary.understandingScore },
                { label: "Confidence", value: data.summary.confidenceScore },
                { label: "Retention", value: data.summary.retentionScore },
                { label: "Focus", value: data.summary.focusConsistency },
                { label: "Challenges", value: data.summary.challengeSuccess },
                { label: "Revision", value: data.summary.revisionCompletion },
              ]}
            />
          </AnalyticsPanel>

          <AnalyticsPanel>
            <PanelTitle icon={<Shield className="size-4 text-focus" />} title="Concept health" />
            <div className="mt-4 grid gap-3 sm:grid-cols-4">
              <HealthCard label="Strong" value={data.summary.conceptHealth.green} tone="green" />
              <HealthCard label="Learning" value={data.summary.conceptHealth.yellow} tone="yellow" />
              <HealthCard label="Weak" value={data.summary.conceptHealth.orange} tone="orange" />
              <HealthCard label="Critical" value={data.summary.conceptHealth.red} tone="red" />
            </div>
            <div className="mt-4 rounded-2xl border border-border bg-card/60 p-3">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>Mastery progress</span>
                <span>{data.summary.masteryProgress}%</span>
              </div>
              <Progress className="h-2 bg-secondary" value={data.summary.masteryProgress} />
            </div>
          </AnalyticsPanel>
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
          <AnalyticsPanel>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-[0.22em] text-subtle-foreground">
                  Confidence evolution
                </p>
                <h2 className="mt-2 text-xl font-semibold">Understanding growth</h2>
              </div>
              <Sparkles className="size-5 text-ai" />
            </div>
            <LineChart data={confidenceEvolution} />
            <div className="mt-4 grid gap-2">
              {data.understandingGrowth.slice(-5).map((item, index) => (
                <div
                  className="flex items-center justify-between rounded-2xl border border-border bg-card/60 px-3 py-2 text-sm"
                  key={`${item.label}-${index}`}
                >
                  <span className="truncate text-muted-foreground">{item.label}</span>
                  <span className="text-focus">
                    {item.before}/10 -&gt; {item.after}/10 +{item.delta}
                  </span>
                </div>
              ))}
              {data.understandingGrowth.length === 0 ? (
                <p className="text-sm text-muted-foreground">Log your first delta to start the story.</p>
              ) : null}
            </div>
          </AnalyticsPanel>

          <AnalyticsPanel>
            <div className="mb-4">
              <p className="text-[10px] uppercase tracking-[0.22em] text-subtle-foreground">
                Honest check-in
              </p>
              <h2 className="mt-2 text-xl font-semibold">Log understanding</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Capture the shift. This powers revision priority.
              </p>
            </div>
            <div className="space-y-3">
              <select
                className="h-11 w-full rounded-2xl border border-border bg-background/60 px-3 text-sm text-foreground outline-none focus:border-ai/60 focus:ring-2 focus:ring-ai/20"
                onChange={(event) => setSelectedSubtaskId(event.target.value)}
                value={selectedSubtaskId}
              >
                {data.concepts.length === 0 ? <option value="">No concepts yet</option> : null}
                {data.concepts.map((concept) => (
                  <option key={concept.id} value={concept.id}>
                    {concept.title}
                  </option>
                ))}
              </select>
              <Rating label="Before" value={before} onChange={setBefore} />
              <Rating label="After" value={after} onChange={setAfter} />
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <Button disabled={isPending || !selectedSubtaskId} onClick={recordRating} variant="ai">
                Save delta
                <ArrowUpRight className="size-4" />
              </Button>
            </div>
          </AnalyticsPanel>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <AnalyticsPanel>
            <PanelTitle icon={<Clock className="size-4 text-revision" />} title="Study trends" />
            <div className="mt-4 space-y-3">
              {data.studyHours.length ? (
                data.studyHours.map((concept) => (
                  <BarRow
                    key={concept.id}
                    label={concept.title}
                    value={concept.hoursInvested}
                    max={Math.max(...data.studyHours.map((c) => c.hoursInvested), 1)}
                    suffix="h"
                    tone="revision"
                  />
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No study hours yet.</p>
              )}
            </div>
          </AnalyticsPanel>

          <AnalyticsPanel>
            <PanelTitle icon={<Shield className="size-4 text-ai" />} title="Belt distribution" />
            <div className="mt-4 space-y-3">
              {data.beltDistribution.map((item) => (
                <BarRow
                  key={item.belt}
                  label={beltMeta[item.belt].label}
                  value={item.count}
                  max={Math.max(...data.beltDistribution.map((b) => b.count), 1)}
                  suffix=""
                  tone="ai"
                />
              ))}
            </div>
          </AnalyticsPanel>

          <AnalyticsPanel>
            <PanelTitle icon={<Gauge className="size-4 text-focus" />} title="Focus quality" />
            <LineChart data={data.qualityTrend.map((item) => item.quality)} max={5} tone="focus" />
            <p className="mt-4 text-sm leading-6 text-muted-foreground">
              Consistency: {data.summary.focusConsistency}%. Quality matters more than raw hours.
            </p>
          </AnalyticsPanel>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <ConceptList title="Weak concepts" concepts={data.weakConcepts} tone="challenge" />
          <ConceptList title="Flagged concepts" concepts={data.flaggedConcepts} tone="ai" />
          <ConceptList title="Revision due" concepts={data.revisionDueItems} tone="revision" />
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <AnalyticsPanel>
            <PanelTitle icon={<Sparkles className="size-4 text-ai" />} title="Knowledge radar" />
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <RadarBucket label="Strong" concepts={data.knowledgeRadar.strong} />
              <RadarBucket label="Weak" concepts={data.knowledgeRadar.weak} />
              <RadarBucket label="Decaying" concepts={data.knowledgeRadar.decaying} />
              <RadarBucket label="Growing" concepts={data.knowledgeRadar.growing} />
            </div>
          </AnalyticsPanel>

          <AnalyticsPanel>
            <PanelTitle icon={<RefreshCw className="size-4 text-revision" />} title="Revision need engine" />
            <div className="mt-4 space-y-3">
              {data.revisionNeeds.length ? (
                data.revisionNeeds.map((need) => (
                  <div className="rounded-2xl border border-border bg-card/60 p-3" key={`${need.concept}-${need.reason}`}>
                    <div className="flex items-center justify-between gap-3">
                      <p className="truncate text-sm font-semibold">{need.concept}</p>
                      <span className="text-xs text-revision">{need.priority}%</span>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">{need.reason}</p>
                    <p className="mt-2 text-[10px] uppercase tracking-[0.18em] text-subtle-foreground">
                      {need.recommendedAction.replaceAll("_", " ")}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No urgent revision needs.</p>
              )}
            </div>
          </AnalyticsPanel>
        </section>
      </div>
    </div>
  );
}

function AnalyticsPanel({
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

function MetricCard({
  icon: Icon,
  label,
  tone,
  value,
}: {
  icon: typeof TrendingUp;
  label: string;
  tone: "ai" | "focus" | "challenge" | "revision";
  value: string;
}) {
  const color = {
    ai: "text-ai",
    focus: "text-focus",
    challenge: "text-challenge",
    revision: "text-revision",
  }[tone];
  return (
    <AnalyticsPanel>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-[0.18em] text-subtle-foreground">{label}</p>
          <p className="mt-2 text-2xl font-semibold">{value}</p>
        </div>
        <Icon className={cn("size-6", color)} />
      </div>
    </AnalyticsPanel>
  );
}

function Rating({
  label,
  onChange,
  value,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex justify-between text-sm text-muted-foreground">
        <span>{label}</span>
        <span>{value}/10</span>
      </div>
      <input
        className="w-full accent-ai"
        max={10}
        min={1}
        onChange={(event) => onChange(Number(event.target.value))}
        type="range"
        value={value}
      />
    </div>
  );
}

function BarRow({
  label,
  max,
  suffix,
  tone,
  value,
}: {
  label: string;
  value: number;
  max: number;
  suffix: string;
  tone: "ai" | "focus" | "challenge" | "revision";
}) {
  const fill = {
    ai: "bg-ai",
    focus: "bg-focus",
    challenge: "bg-challenge",
    revision: "bg-revision",
  }[tone];
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-muted-foreground">
        <span className="truncate">{label}</span>
        <span>
          {value}
          {suffix}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div className={cn("h-full rounded-full", fill)} style={{ width: `${(value / max) * 100}%` }} />
      </div>
    </div>
  );
}

function LineChart({
  data,
  max = 10,
  tone = "ai",
}: {
  data: number[];
  max?: number;
  tone?: "ai" | "focus";
}) {
  const points = data.length > 1 ? data : [0, ...(data.length ? data : [0])];
  const polyline = points
    .map(
      (value, index) =>
        `${(index / (points.length - 1)) * 100},${100 - (value / max) * 100}`,
    )
    .join(" ");
  const stroke = tone === "focus" ? "var(--focus)" : "var(--ai)";
  return (
    <svg className="h-44 w-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <linearGradient id={`analytics-line-${tone}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.45" />
          <stop offset="100%" stopColor={stroke} />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        points={polyline}
        stroke={`url(#analytics-line-${tone})`}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="3"
      />
    </svg>
  );
}

function RadarChart({ axes }: { axes: Array<{ label: string; value: number }> }) {
  const center = 50;
  const radius = 36;
  const points = axes
    .map((axis, index) => {
      const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
      const scaled = (Math.max(0, Math.min(100, axis.value)) / 100) * radius;
      return `${center + Math.cos(angle) * scaled},${center + Math.sin(angle) * scaled}`;
    })
    .join(" ");

  const rings = [0.33, 0.66, 1].map((scale) =>
    axes
      .map((_, index) => {
        const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
        return `${center + Math.cos(angle) * radius * scale},${center + Math.sin(angle) * radius * scale}`;
      })
      .join(" "),
  );

  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_180px]">
      <svg className="h-64 w-full" viewBox="0 0 100 100">
        {rings.map((ring) => (
          <polygon
            className="fill-none stroke-border"
            key={ring}
            points={ring}
            strokeWidth="0.8"
          />
        ))}
        {axes.map((_, index) => {
          const angle = (Math.PI * 2 * index) / axes.length - Math.PI / 2;
          return (
            <line
              className="stroke-border"
              key={index}
              strokeWidth="0.7"
              x1={center}
              x2={center + Math.cos(angle) * radius}
              y1={center}
              y2={center + Math.sin(angle) * radius}
            />
          );
        })}
        <polygon
          className="fill-ai/20 stroke-ai"
          points={points}
          strokeLinejoin="round"
          strokeWidth="1.6"
        />
      </svg>
      <div className="space-y-2">
        {axes.map((axis) => (
          <div className="flex items-center justify-between rounded-xl border border-border bg-card/60 px-3 py-2 text-xs" key={axis.label}>
            <span className="text-muted-foreground">{axis.label}</span>
            <span className="font-semibold text-foreground">{axis.value}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function HealthCard({
  label,
  tone,
  value,
}: {
  label: string;
  value: number;
  tone: "green" | "yellow" | "orange" | "red";
}) {
  const toneClass = {
    green: "border-focus/20 bg-focus/10 text-focus",
    yellow: "border-warning/20 bg-warning/10 text-warning",
    orange: "border-challenge/20 bg-challenge/10 text-challenge",
    red: "border-destructive/20 bg-destructive/10 text-destructive",
  }[tone];

  return (
    <div className={cn("rounded-2xl border p-3", toneClass)}>
      <p className="text-[10px] uppercase tracking-[0.16em] opacity-80">{label}</p>
      <p className="mt-2 text-2xl font-semibold">{value}</p>
    </div>
  );
}

function ConceptList({
  concepts,
  title,
  tone,
}: {
  title: string;
  concepts: ConceptMetric[];
  tone: "ai" | "challenge" | "revision";
}) {
  const iconColor = {
    ai: "text-ai",
    challenge: "text-challenge",
    revision: "text-revision",
  }[tone];
  return (
    <AnalyticsPanel>
      <PanelTitle icon={<RefreshCw className={cn("size-4", iconColor)} />} title={title} />
      <div className="mt-4 space-y-3">
        {concepts.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing here yet. Nice.</p>
        ) : (
          concepts.map((concept) => (
            <div className="rounded-2xl border border-border bg-card/60 p-3" key={concept.id}>
              <div className="flex justify-between gap-3">
                <p className="truncate text-sm font-medium">{concept.title}</p>
                <span className={cn("text-xs", healthColor(concept.health))}>
                  {concept.understandingScore}%
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {concept.hierarchy} / risk {concept.risk}
              </p>
              <Progress className="mt-3 h-1.5 bg-secondary" value={concept.understandingScore} />
            </div>
          ))
        )}
      </div>
    </AnalyticsPanel>
  );
}

function RadarBucket({ concepts, label }: { label: string; concepts: ConceptMetric[] }) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-subtle-foreground">{label}</p>
      <div className="mt-3 space-y-2">
        {concepts.length ? (
          concepts.slice(0, 3).map((concept) => (
            <div className="flex items-center justify-between gap-3 text-xs" key={concept.id}>
              <span className="truncate text-muted-foreground">{concept.title}</span>
              <span className={healthColor(concept.health)}>{concept.understandingScore}%</span>
            </div>
          ))
        ) : (
          <p className="text-xs text-subtle-foreground">Quiet</p>
        )}
      </div>
    </div>
  );
}

function healthColor(health: ConceptMetric["health"]) {
  if (health === "green") return "text-focus";
  if (health === "yellow") return "text-warning";
  if (health === "orange") return "text-challenge";
  return "text-destructive";
}

function PanelTitle({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-2 text-sm font-medium">
      {icon}
      {title}
    </div>
  );
}
