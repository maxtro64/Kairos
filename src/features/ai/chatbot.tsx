"use client";

import { FormEvent, useMemo, useState } from "react";
import { Bot, BrainCircuit, Send, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  provider?: string;
  modelUsed?: string;
  subjectDetected?: string;
  taskTypeDetected?: string;
  fallbackUsed?: boolean;
};

type ChatResponse = {
  answer: string;
  modelUsed: string;
  provider: string;
  subjectDetected: string;
  taskTypeDetected: string;
  fallbackUsed: boolean;
};

const modelOptions = [
  { value: "auto", label: "Auto" },
  { value: "qwen", label: "Qwen" },
  { value: "deepseek", label: "DeepSeek" },
  { value: "kimi", label: "Kimi" },
  { value: "gemini", label: "Gemini" },
  { value: "openrouter", label: "OpenRouter" },
] as const;

export function AiChatbot() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "Ask me to revise, debug, summarize, or evaluate an answer. I will route the request to the best model automatically.",
      provider: "auto",
      modelUsed: "router",
      subjectDetected: "general_revision",
      taskTypeDetected: "general_chat",
    },
  ]);
  const [message, setMessage] = useState("");
  const [modelOverride, setModelOverride] = useState("auto");
  const [userLevel, setUserLevel] = useState("beginner");
  const [mode, setMode] = useState("quick");
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState("");

  const lastAiMessage = useMemo(
    () => [...messages].reverse().find((item) => item.role === "assistant"),
    [messages],
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || isLoading) return;

    setMessages((current) => [...current, { role: "user", content: trimmed }]);
    setMessage("");
    setIsLoading(true);
    setStatus(
      modelOverride === "auto"
        ? "Kairos is thinking..."
        : `Kairos is trying ${modelOverride}...`,
    );

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          modelOverride,
          userLevel,
          mode,
        }),
      });

      if (!response.ok) {
        throw new Error("AI chat request failed");
      }

      const data = (await response.json()) as ChatResponse;
      setStatus(data.fallbackUsed ? "This model failed, switched to backup." : "");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: data.answer,
          provider: data.provider,
          modelUsed: data.modelUsed,
          subjectDetected: data.subjectDetected,
          taskTypeDetected: data.taskTypeDetected,
          fallbackUsed: data.fallbackUsed,
        },
      ]);
    } catch {
      setStatus("This model failed, switching to backup did not recover yet.");
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content:
            "I could not reach the AI providers right now. Try again in a moment, or switch to another model.",
          provider: "offline",
          modelUsed: "none",
          subjectDetected: "unknown",
          taskTypeDetected: "general_chat",
          fallbackUsed: true,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">AI Router</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Kairos Chat</h1>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            One chat surface, multiple model brains. Gemini handles fast study
            work, DeepSeek handles reasoning, and OpenRouter catches provider failures.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Badge label={lastAiMessage?.provider ?? "auto"} />
          <Badge label={lastAiMessage?.subjectDetected ?? "general_revision"} />
          <Badge label={lastAiMessage?.taskTypeDetected ?? "general_chat"} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="flex min-h-[620px] flex-col rounded-[var(--radius)] border border-border bg-card shadow-[var(--shadow-soft)]">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="flex size-8 items-center justify-center rounded-[var(--radius)] bg-accent text-accent-foreground">
                <Bot className="size-4" />
              </span>
              Adaptive model routing
            </div>
            {status ? <span className="text-xs text-muted-foreground">{status}</span> : null}
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            {messages.map((item, index) => (
              <article
                className={
                  item.role === "user"
                    ? "ml-auto max-w-[82%] rounded-[var(--radius)] bg-accent px-4 py-3 text-sm text-accent-foreground"
                    : "max-w-[88%] rounded-[var(--radius)] border border-border bg-card px-4 py-3 text-sm text-foreground"
                }
                key={`${item.role}-${index}`}
              >
                <p className="whitespace-pre-wrap leading-6">{item.content}</p>
                {item.role === "assistant" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Badge label={item.provider ?? "auto"} />
                    <Badge label={item.modelUsed ?? "router"} />
                    {item.fallbackUsed ? <Badge label="fallback used" /> : null}
                  </div>
                ) : null}
              </article>
            ))}
          </div>

          <form className="border-t border-border p-4" onSubmit={handleSubmit}>
            <div className="flex gap-2">
              <textarea
                className="min-h-14 flex-1 resize-none rounded-[var(--radius)] border border-border bg-background px-3 py-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-accent"
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Try: Fix this React hydration error..."
                value={message}
              />
              <Button disabled={isLoading || !message.trim()} size="icon" type="submit">
                <Send className="size-4" />
                <span className="sr-only">Send</span>
              </Button>
            </div>
          </form>
        </div>

        <aside className="space-y-4">
          <Panel title="Model override" icon={<BrainCircuit className="size-4" />}>
            <select
              className="w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground"
              onChange={(event) => setModelOverride(event.target.value)}
              value={modelOverride}
            >
              {modelOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <p className="mt-2 text-xs leading-5 text-muted-foreground">
              Auto mode lets Kairos route by subject, task type, and intent. Manual mode is
              respected unless that provider fails.
            </p>
          </Panel>

          <Panel title="Learning style" icon={<Sparkles className="size-4" />}>
            <label className="text-xs text-muted-foreground" htmlFor="user-level">
              Level
            </label>
            <select
              className="mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground"
              id="user-level"
              onChange={(event) => setUserLevel(event.target.value)}
              value={userLevel}
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>

            <label className="mt-3 block text-xs text-muted-foreground" htmlFor="chat-mode">
              Mode
            </label>
            <select
              className="mt-1 w-full rounded-[var(--radius)] border border-border bg-background px-3 py-2 text-sm text-foreground"
              id="chat-mode"
              onChange={(event) => setMode(event.target.value)}
              value={mode}
            >
              <option value="quick">Quick</option>
              <option value="guided">Guided</option>
              <option value="deep">Deep</option>
            </select>
          </Panel>
        </aside>
      </div>
    </section>
  );
}

function Badge({ label }: { label: string }) {
  return (
    <span className="rounded-full border border-border bg-background px-2.5 py-1 text-xs text-muted-foreground">
      {label}
    </span>
  );
}

function Panel({
  children,
  icon,
  title,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  title: string;
}) {
  return (
    <div className="rounded-[var(--radius)] border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2 text-sm font-medium">
        {icon}
        {title}
      </div>
      {children}
    </div>
  );
}
