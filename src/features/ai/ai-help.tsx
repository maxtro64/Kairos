"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  BookOpen,
  Brain,
  FileText,
  Lightbulb,
  MessageSquare,
  Send,
  Sparkles,
  Swords,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type AiHelpAction =
  | "ask"
  | "explain_concept"
  | "solve_doubt"
  | "generate_example"
  | "suggest_revision"
  | "generate_challenge";

type SubtaskOption = {
  id: string;
  title: string;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
  status: string;
  progress: number;
};

type ContextResponse = {
  subtasks: SubtaskOption[];
  activeSession: { id: string; subtaskId: string } | null;
};

type HelpResponse = {
  answer: string;
  modelUsed: string;
  provider: string;
  fallbackUsed: boolean;
  selectedNode: {
    id: string;
    title: string;
    taskTitle: string;
    roadmapTitle: string;
    goalTitle: string;
  } | null;
  action: AiHelpAction;
  contextSummary: {
    notes: number;
    openDoubts: number;
    challenges: number;
    masteryStatus: string;
    weakAreas: string[];
  };
};

type ChatMessage = {
  sender: "user" | "ai";
  text: string;
  meta?: HelpResponse;
};

const actions: Array<{ id: AiHelpAction; label: string; icon: typeof MessageSquare; prompt: string }> = [
  {
    id: "ask",
    label: "Ask AI",
    icon: MessageSquare,
    prompt: "Answer using my current learning context.",
  },
  {
    id: "explain_concept",
    label: "Explain Concept",
    icon: BookOpen,
    prompt: "Explain the selected concept with a simple example and one recall question.",
  },
  {
    id: "solve_doubt",
    label: "Solve Doubt",
    icon: Brain,
    prompt: "Help me resolve the most important open doubt in this node.",
  },
  {
    id: "generate_example",
    label: "Generate Example",
    icon: Lightbulb,
    prompt: "Generate a concrete example connected to my notes.",
  },
  {
    id: "suggest_revision",
    label: "Suggest Revision",
    icon: FileText,
    prompt: "Tell me what to revise next and why.",
  },
  {
    id: "generate_challenge",
    label: "Generate Challenge",
    icon: Swords,
    prompt: "Create a mastery-style challenge for this node.",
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

export function AiHelp() {
  const [activeAction, setActiveAction] = useState<AiHelpAction>("ask");
  const [subtasks, setSubtasks] = useState<SubtaskOption[]>([]);
  const [selectedSubtaskId, setSelectedSubtaskId] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "ai",
      text: "Pick a learning node and ask me something. I’ll use your notes, doubts, challenges, and mastery status.",
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const activeNode = useMemo(
    () => subtasks.find((subtask) => subtask.id === selectedSubtaskId),
    [selectedSubtaskId, subtasks],
  );

  useEffect(() => {
    let cancelled = false;
    api("/api/focus/sessions")
      .then((data: ContextResponse) => {
        if (cancelled) return;
        setSubtasks(data.subtasks);
        setSelectedSubtaskId(data.activeSession?.subtaskId ?? data.subtasks[0]?.id ?? "");
      })
      .catch((caught) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : "Failed to load learning context");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function send(message = inputValue, action = activeAction) {
    const clean = message.trim();
    if (!clean) return;

    setError(null);
    setMessages((prev) => [...prev, { sender: "user", text: clean }]);
    setInputValue("");

    startTransition(async () => {
      try {
        const result = (await api("/api/ai/help", {
          method: "POST",
          body: JSON.stringify({
            message: clean,
            action,
            subtaskId: selectedSubtaskId || undefined,
            userLevel: "intermediate",
            mode: action === "ask" ? "guided" : "quick",
            modelOverride: "auto",
          }),
        })) as HelpResponse;

        setMessages((prev) => [
          ...prev,
          { sender: "ai", text: result.answer, meta: result },
        ]);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "AI Help failed");
        setMessages((prev) => [
          ...prev,
          {
            sender: "ai",
            text:
              "This model failed before answering. Try again in a moment, or add a note/doubt so Kairos has stronger context to work with.",
          },
        ]);
      }
    });
  }

  return (
    <div className="learnos-panel grid gap-5 p-4 shadow-xl sm:p-5 lg:grid-cols-12" style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}>
      <div className="space-y-4 lg:col-span-4">
        <div>
          <span className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7c3aed]">
            <Sparkles className="size-4" />
            Contextual AI Help
          </span>
          <p className="text-xs leading-5 text-white/50">
            Ask AI uses your selected node, notes, doubts, challenges, and mastery evidence.
          </p>
        </div>

        <div className="rounded-xl border border-white/5 bg-black/20 p-3">
          <label className="mb-2 block text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
            Learning context
          </label>
          <select
            className="h-10 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-white outline-none focus:border-ai/50"
            onChange={(event) => setSelectedSubtaskId(event.target.value)}
            value={selectedSubtaskId}
          >
            {subtasks.length === 0 ? (
              <option value="">No learning nodes available</option>
            ) : (
              subtasks.map((subtask) => (
                <option key={subtask.id} value={subtask.id}>
                  {subtask.goalTitle} / {subtask.title}
                </option>
              ))
            )}
          </select>
          {activeNode ? (
            <div className="mt-3 rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs text-white/55">
              <p className="font-semibold text-white">{activeNode.title}</p>
              <p className="mt-1">
                {activeNode.roadmapTitle} / {activeNode.taskTitle}
              </p>
              <p className="mt-2 text-[10px] uppercase tracking-[0.16em] text-white/35">
                {activeNode.status} · {activeNode.progress}% progress
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-1.5">
          {actions.map((action) => {
            const Icon = action.icon;
            const isActive = activeAction === action.id;
            return (
              <button
                className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-bold transition-all ${
                  isActive
                    ? "border-[#7c3aed]/30 bg-[#7c3aed]/10 text-white"
                    : "border-white/5 bg-white/[0.02] text-gray-400 hover:text-white"
                }`}
                key={action.id}
                onClick={() => {
                  setActiveAction(action.id);
                  setInputValue(action.prompt);
                }}
                type="button"
              >
                <Icon className="size-4 shrink-0" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex h-[560px] flex-col justify-between rounded-xl border border-white/5 bg-black/20 p-4 lg:col-span-8">
        <div className="mb-4 flex-1 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg, index) => (
            <div
              className={`max-w-[88%] rounded-xl p-3 text-xs leading-relaxed ${
                msg.sender === "user"
                  ? "ml-auto bg-[#7c3aed] text-white"
                  : "border border-white/5 bg-white/[0.03] text-gray-200"
              }`}
              key={`${msg.sender}-${index}`}
            >
              <span className="mb-1 block text-[8px] font-bold uppercase tracking-wider text-white/40">
                {msg.sender === "user" ? "You" : "Kairos AI Mentor"}
              </span>
              <p className="whitespace-pre-wrap">{msg.text}</p>
              {msg.meta ? (
                <div className="mt-3 grid gap-2 border-t border-white/5 pt-2 text-[10px] text-white/40 sm:grid-cols-2">
                  <span>
                    Model: {msg.meta.provider} / {msg.meta.modelUsed}
                    {msg.meta.fallbackUsed ? " · fallback" : ""}
                  </span>
                  <span>
                    Context: {msg.meta.contextSummary.notes} notes ·{" "}
                    {msg.meta.contextSummary.openDoubts} doubts ·{" "}
                    {msg.meta.contextSummary.challenges} challenges
                  </span>
                  <span className="sm:col-span-2">
                    Mastery: {msg.meta.contextSummary.masteryStatus}
                  </span>
                </div>
              ) : null}
            </div>
          ))}
          {isPending ? (
            <div className="w-fit rounded-xl border border-ai/20 bg-ai/10 px-3 py-2 text-xs text-ai">
              Kairos is reading your learning context...
            </div>
          ) : null}
        </div>

        {error ? (
          <p className="mb-3 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}

        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send();
          }}
        >
          <Input
            className="h-10 border-white/10 bg-black/40 text-xs text-white placeholder:text-white/35"
            onChange={(event) => setInputValue(event.target.value)}
            placeholder={`Ask AI to ${actions.find((action) => action.id === activeAction)?.label.toLowerCase()}...`}
            value={inputValue}
          />
          <Button className="h-10 rounded-lg px-3 text-xs" disabled={isPending} type="submit" variant="ai">
            <Send className="size-3.5" />
          </Button>
        </form>
      </div>
    </div>
  );
}
