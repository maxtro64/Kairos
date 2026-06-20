"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  Brain,
  CheckCircle2,
  HelpCircle,
  Link2,
  Plus,
  RefreshCw,
  Swords,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type DoubtStatus = "open" | "resolved" | "archived";
type DoubtTab = "all" | "open" | "resolved";

type SubtaskOption = {
  id: string;
  title: string;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
};

type Doubt = {
  id: string;
  title: string;
  description: string;
  status: DoubtStatus;
  conceptTags: string[];
  revisionSessionId: string | null;
  generatedChallengeId: string | null;
  createdAt: string | Date;
  updatedAt: string | Date;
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
  focusSession: { id: string; startedAt: string | Date; status: string } | null;
};

type DoubtResponse = {
  doubts: Doubt[];
  counts: { all: number; open: number; resolved: number; archived: number };
};

type DoubtsManagerProps = {
  subtasks: SubtaskOption[];
  activeSession: { id: string; subtaskId: string } | null;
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
    // try to parse JSON error, fallback to text
    const bodyText = await response.text().catch(() => "");
    try {
      const body = JSON.parse(bodyText) as { error?: string } | null;
      throw new Error(body?.error ?? `Request failed: ${response.status}`);
    } catch {
      throw new Error(bodyText || `Request failed: ${response.status}`);
    }
  }

  // attempt to parse JSON, fallback to text
  const text = await response.text().catch(() => "");
  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as Record<string, unknown>;
  }
}

function displayStatus(status: DoubtStatus) {
  if (status === "open") return "Open";
  if (status === "resolved") return "Resolved";
  return "Archived";
}

export function DoubtsManager({ subtasks, activeSession }: DoubtsManagerProps) {
  const [tab, setTab] = useState<DoubtTab>("open");
  const [doubts, setDoubts] = useState<Doubt[]>([]);
  const [counts, setCounts] = useState<DoubtResponse["counts"]>({
    all: 0,
    open: 0,
    resolved: 0,
    archived: 0,
  });
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [subtaskId, setSubtaskId] = useState(activeSession?.subtaskId ?? subtasks[0]?.id ?? "");
  const [conceptTags, setConceptTags] = useState("");
  const [message, setMessage] = useState("Loading doubts...");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const effectiveSubtaskId = subtaskId || activeSession?.subtaskId || subtasks[0]?.id || "";

  const selectedSubtask = useMemo(
    () => subtasks.find((subtask) => subtask.id === effectiveSubtaskId),
    [effectiveSubtaskId, subtasks],
  );

  async function refresh(nextTab = tab) {
    const params = new URLSearchParams();
    params.set("status", nextTab);
    const data = (await api(`/api/doubts?${params.toString()}`)) as DoubtResponse;
    setDoubts(data.doubts);
    setCounts(data.counts);
    setMessage(data.doubts.length === 0 ? "No doubts in this view" : "Doubts loaded");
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
    const params = new URLSearchParams();
    params.set("status", tab);
    api(`/api/doubts?${params.toString()}`)
      .then((data: DoubtResponse) => {
        if (cancelled) return;
        setDoubts(data.doubts);
        setCounts(data.counts);
        setMessage(data.doubts.length === 0 ? "No doubts in this view" : "Doubts loaded");
      })
      .catch((caught) => {
        if (cancelled) return;
        setError(caught instanceof Error ? caught.message : "Failed to load doubts");
      });
    return () => {
      cancelled = true;
    };
  }, [tab]);

  function addDoubt(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!effectiveSubtaskId) {
      setError("Create a learning node before adding doubts.");
      return;
    }

    run(async () => {
      // optimistic UI: add a temp doubt immediately
      const tempId = `temp:${Date.now()}`;
      const temp: Doubt = {
        id: tempId,
        title: title || "(no title)",
        description: description || title || "",
        status: "open",
        conceptTags: (conceptTags || "").split(",").map((t) => t.trim()).filter(Boolean),
        revisionSessionId: null,
        generatedChallengeId: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        subtask: {
          id: effectiveSubtaskId,
          title: selectedSubtask?.title ?? "",
          task: { id: "", title: selectedSubtask?.taskTitle ?? "", roadmap: { id: "", title: selectedSubtask?.roadmapTitle ?? "", goal: { id: "", title: selectedSubtask?.goalTitle ?? "" } } },
        },
        focusSession: activeSession?.subtaskId === effectiveSubtaskId ? { id: activeSession.id, startedAt: new Date().toISOString(), status: "running" } : null,
      };

      setDoubts((prev) => [temp, ...prev]);

      try {
        const result = (await api("/api/doubts", {
          method: "POST",
          body: JSON.stringify({
            title,
            description: description || title,
            subtaskId: effectiveSubtaskId,
            focusSessionId: activeSession?.subtaskId === effectiveSubtaskId ? activeSession.id : null,
            conceptTags: conceptTags
              .split(",")
              .map((tag) => tag.trim())
              .filter(Boolean),
          }),
        })) as { doubt: Doubt };

        // replace temp with actual
        setDoubts((prev) => [result.doubt, ...prev.filter((d) => d.id !== tempId)]);
        setTitle("");
        setDescription("");
        setConceptTags("");
        setTab("open");
        setMessage("Doubt created");
      } catch (err) {
        // remove temp and rethrow to run()'s error handling
        setDoubts((prev) => prev.filter((d) => d.id !== tempId));
        throw err;
      }
    });
  }

  function resolve(id: string) {
    run(async () => {
      // optimistic update: mark as resolved locally
      const prev = doubts;
      setDoubts((list) => list.map((d) => (d.id === id ? { ...d, status: "resolved" } : d)));
      try {
        await api(`/api/doubts/${id}/resolve`, { method: "POST", body: "{}" });
        setMessage("Doubt resolved");
      } catch (err) {
        // revert
        setDoubts(prev);
        throw err;
      }
    });
  }

  function sendToRevision(id: string) {
    run(async () => {
      // optimistic: mark revisionSessionId as pending
      const prev = doubts;
      setDoubts((list) => list.map((d) => (d.id === id ? { ...d, revisionSessionId: d.revisionSessionId ?? "pending" } : d)));
      try {
        await api(`/api/doubts/${id}/send-to-revision`, { method: "POST", body: "{}" });
        setMessage("Sent to guided revision");
      } catch (err) {
        setDoubts(prev);
        throw err;
      }
    });
  }

  function generateChallenge(id: string) {
    run(async () => {
      // optimistic: mark generatedChallengeId as pending
      const prev = doubts;
      setDoubts((list) => list.map((d) => (d.id === id ? { ...d, generatedChallengeId: d.generatedChallengeId ?? "pending" } : d)));
      try {
        await api(`/api/doubts/${id}/generate-challenge`, {
          method: "POST",
          body: JSON.stringify({ type: "understanding" }),
        });
        setMessage("Challenge generated");
      } catch (err) {
        setDoubts(prev);
        throw err;
      }
    });
  }

  return (
    <div className="learnos-card space-y-4 p-5">
      <div className="flex items-center justify-between gap-3 border-b border-white/5 pb-2">
        <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.25em] text-[#06b6d4]">
          <HelpCircle className="size-4 text-[#06b6d4]" /> Doubts Manager
        </span>
        <Button
          className="h-8 px-2 text-[10px]"
          disabled={isPending}
          onClick={() => run(() => refresh(tab))}
          size="sm"
          type="button"
          variant="ghost"
        >
          <RefreshCw className="size-3.5" />
        </Button>
      </div>

      <div className="grid grid-cols-3 gap-1.5">
        {(["all", "open", "resolved"] as const).map((option) => (
          <button
            className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition-all ${
              tab === option
                ? "border-[#06b6d4]/30 bg-[#06b6d4]/10 text-white"
                : "border-white/5 bg-white/[0.02] text-gray-400 hover:text-white"
            }`}
            key={option}
            onClick={() => setTab(option)}
            type="button"
          >
            {option === "all" ? "All" : option === "open" ? "Open" : "Resolved"} ·{" "}
            {counts[option]}
          </button>
        ))}
      </div>

      <form className="space-y-2 rounded-xl border border-white/5 bg-white/[0.015] p-3" onSubmit={addDoubt}>
        <Input
          className="h-9 border-white/10 bg-black/40 text-xs text-white placeholder:text-white/35"
          onChange={(event) => setTitle(event.target.value)}
          placeholder="What is your doubt?"
          required
          value={title}
        />
        <textarea
          className="min-h-20 w-full resize-none rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white outline-none placeholder:text-white/35 focus:border-ai/50"
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Add context, failed examples, or what feels confusing..."
          value={description}
        />
        <select
          className="h-9 w-full rounded-xl border border-white/10 bg-black/40 px-3 text-xs text-white outline-none focus:border-ai/50"
          onChange={(event) => setSubtaskId(event.target.value)}
          value={effectiveSubtaskId}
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
        <Input
          className="h-9 border-white/10 bg-black/40 text-xs text-white placeholder:text-white/35"
          onChange={(event) => setConceptTags(event.target.value)}
          placeholder="#recursion, #proof"
          value={conceptTags}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="truncate text-[10px] text-gray-500">
            {selectedSubtask
              ? `${selectedSubtask.roadmapTitle} / ${selectedSubtask.taskTitle}`
              : "Select a linked learning node"}
          </p>
          <Button className="h-8 rounded-lg px-3 text-xs" disabled={isPending} type="submit" variant="ai">
            <Plus className="size-3.5" /> Add
          </Button>
        </div>
      </form>

      {error ? (
        <p className="rounded-xl border border-destructive/25 bg-destructive/10 px-3 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : (
        <p className="text-[10px] text-gray-500">{message}</p>
      )}

      <div className="max-h-[380px] space-y-3 overflow-y-auto pr-1">
        {doubts.length === 0 ? (
          <div className="rounded-xl border border-white/5 bg-white/[0.01] p-4 text-center text-xs text-gray-500">
            No doubts here. Add one or capture it from Focus Chamber.
          </div>
        ) : (
          doubts.map((doubt) => (
            <div
              className="space-y-2 rounded-xl border border-white/5 bg-white/[0.01] p-3.5 text-left"
              key={doubt.id}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-xs font-bold leading-tight text-white">{doubt.title}</h4>
                  <p className="mt-1 flex items-center gap-1 text-[10px] text-gray-500">
                    <Link2 className="size-3" />
                    {doubt.subtask.task.roadmap.goal.title} / {doubt.subtask.title}
                  </p>
                </div>
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${
                    doubt.status === "open"
                      ? "border-orange-500/20 bg-orange-500/10 text-orange-400"
                      : "border-emerald-500/20 bg-emerald-500/10 text-emerald-400"
                  }`}
                >
                  {displayStatus(doubt.status)}
                </span>
              </div>

              <p className="line-clamp-3 text-[11px] italic text-gray-400">
                &ldquo;{doubt.description}&rdquo;
              </p>

              <div className="flex flex-wrap gap-1">
                {doubt.conceptTags.map((tag) => (
                  <span
                    className="rounded-full border border-ai/15 bg-ai/10 px-2 py-0.5 text-[9px] text-ai"
                    key={tag}
                  >
                    #{tag}
                  </span>
                ))}
                {doubt.focusSession ? (
                  <span className="rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[9px] text-gray-400">
                    Focus session
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap justify-end gap-1.5 border-t border-white/5 pt-2">
                {doubt.status === "open" ? (
                  <Button
                    className="h-7 text-[9px] text-emerald-400 hover:text-white"
                    onClick={() => resolve(doubt.id)}
                    size="sm"
                    type="button"
                    variant="ghost"
                  >
                    <CheckCircle2 className="mr-1 size-3.5" /> Resolve
                  </Button>
                ) : null}
                <Button
                  className="h-7 text-[9px] text-[#7c3aed] hover:text-white"
                  onClick={() => sendToRevision(doubt.id)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Brain className="mr-1 size-3.5" />
                  {doubt.revisionSessionId ? "Revision linked" : "Revision"}
                </Button>
                <Button
                  className="h-7 text-[9px] text-orange-400 hover:text-white"
                  onClick={() => generateChallenge(doubt.id)}
                  size="sm"
                  type="button"
                  variant="ghost"
                >
                  <Swords className="mr-1 size-3.5" />
                  {doubt.generatedChallengeId ? "Challenge linked" : "Challenge"}
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
