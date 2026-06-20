"use client";

import { useState } from "react";
import { Brain, CheckCircle2, MessageSquareText, Swords } from "lucide-react";
import { RevisionHub } from "./revision-hub";
import { AiRevision } from "./ai-revision";
import { RevisionCompanion } from "@/features/ai/revision-companion";

type RevisionSubtask = {
  id: string;
  title: string;
  status: string;
  progress: number;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
};

type RevisionSession = {
  id: string;
  mode: "quick_refresh" | "guided_revision" | "deep_dive";
  summary: string | null;
  conceptTags: string[];
  analogiesUsed: string[];
  subtask: { title: string };
  messages: Array<{
    id: string;
    role: "user" | "assistant";
    content: string;
    recallQuestion: string | null;
    expectedAnswer?: string | null;
    practiceTask?: string | null;
    challengeRecommendation?: string | null;
  }>;
};

type RevisionViewProps = {
  subtasks: RevisionSubtask[];
  sessions: RevisionSession[];
};

export function RevisionView({ subtasks, sessions }: RevisionViewProps) {
  const [selectedTopic, setSelectedTopic] = useState(subtasks[0]?.title ?? "");

  const flow = [
    { label: "Diagnose", icon: Brain },
    { label: "Explain", icon: MessageSquareText },
    { label: "Recall", icon: CheckCircle2 },
    { label: "Challenge", icon: Swords },
  ];

  return (
    <div className="learnos-page">
      <div className="learnos-panel p-4 sm:p-5">
        <div className="relative z-10 grid gap-4 xl:grid-cols-[minmax(0,1fr)_24rem] xl:items-end">
          <div className="min-w-0">
            <span className="learnos-kicker text-ai">Revision Command</span>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              AI mentor workspace
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Diagnose the weakest concept, repair it with a tight explanation, prove recall, then move into challenge.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-4">
              {flow.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.035] px-3 py-2"
                    key={item.label}
                  >
                    <span className="grid size-7 place-items-center rounded-xl border border-ai/20 bg-ai/10 text-ai">
                      <Icon className="size-3.5" />
                    </span>
                    <span className="text-[11px] font-semibold text-foreground">
                      {index + 1}. {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Nodes</span>
              <strong className="mt-1 block text-lg text-foreground">{subtasks.length}</strong>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.035] p-3">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Sessions</span>
              <strong className="mt-1 block text-lg text-foreground">{sessions.length}</strong>
            </div>
            <div className="rounded-2xl border border-ai/25 bg-ai/10 p-3">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-ai">Mode</span>
              <strong className="mt-1 block text-lg text-foreground">Guided</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[24rem_minmax(0,1fr)] xl:items-stretch">
        <div className="min-h-0 [&>section]:h-full">
          <RevisionHub onSelectTopic={setSelectedTopic} />
        </div>

        <div className="min-w-0 [&>section]:h-full">
          <AiRevision activeTopic={selectedTopic} sessions={sessions} subtasks={subtasks} />
        </div>

        <div className="min-w-0 xl:col-span-2">
          <RevisionCompanion subtasks={subtasks} sessions={sessions} />
        </div>
      </div>
    </div>
  );
}
