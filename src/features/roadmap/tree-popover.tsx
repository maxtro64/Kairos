"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Brain, Clock, FileText, Swords, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { LearningTreeNextAction, LearningTreeNode } from "@/features/learning-tree/types";

interface TreePopoverProps {
  node: LearningTreeNode;
  onClose: () => void;
}

export function TreePopover({ node, onClose }: TreePopoverProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAction(action: LearningTreeNextAction) {
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/learning-tree/node/${encodeURIComponent(node.id)}/action`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => null)) as { error?: string } | null;
          throw new Error(body?.error ?? "Unable to run action");
        }
        const result = (await response.json()) as { href: string };
        router.push(result.href);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Unable to run action");
      }
    });
  }

  return (
    <div className="z-50 w-[min(18rem,calc(100vw-2rem))] rounded-2xl border border-border bg-popover p-5 text-left text-popover-foreground shadow-[0_0_30px_rgba(124,58,237,0.25)]">
      <div className="flex items-center justify-between border-b border-border pb-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-ai">
          {node.type} context
        </span>
        <button aria-label="Close node popover" className="text-muted-foreground transition hover:text-foreground" onClick={onClose} type="button">
          <X className="size-4" />
        </button>
      </div>

      <h3 className="mt-2 text-sm font-extrabold text-foreground">{node.title}</h3>
      <p className="mt-0.5 text-[10px] text-muted-foreground">
        Status: <span className="font-semibold text-revision">{node.masteryStatus}</span>
      </p>
      {node.blockerReason ? (
        <p className="mt-3 rounded-xl border border-challenge/20 bg-challenge/10 p-2 text-xs leading-5 text-challenge">
          {node.blockerReason}
        </p>
      ) : node.recommendationReason ? (
        <p className="mt-3 rounded-xl border border-ai/20 bg-ai/10 p-2 text-xs leading-5 text-muted-foreground">
          {node.recommendationReason}
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Metric label="Progress" value={`${node.progress}%`} />
        <Metric label="Confidence" value={`${node.confidenceScore}%`} />
        <Metric label="Retention" value={node.retentionStatus} />
        <Metric label="Notes" value={`${node.notesCount}`} />
      </div>

      <div className="mt-5 space-y-2">
        {error ? <p className="text-xs text-destructive">{error}</p> : null}
        <Button
          className="h-9 w-full justify-center text-xs"
          disabled={isPending || node.masteryStatus === "locked"}
          onClick={() => runAction("start_focus")}
          type="button"
          variant="ai"
        >
          <Clock className="mr-1.5 size-3.5" /> Start Focus
        </Button>
        <div className="grid grid-cols-3 gap-2">
          <Button
            className="h-8 justify-center border-white/10 text-[10px]"
            disabled={isPending || node.masteryStatus === "locked"}
            onClick={() => runAction("revise")}
            type="button"
            variant="secondary"
          >
            <Brain className="mr-1 size-3" /> Revise
          </Button>
          <Button
            className="h-8 justify-center border-white/10 text-[10px]"
            disabled={isPending || node.masteryStatus === "locked"}
            onClick={() => runAction("challenge")}
            type="button"
            variant="secondary"
          >
            <Swords className="mr-1 size-3" /> Arena
          </Button>
          <Button
            className="h-8 justify-center border-white/10 text-[10px]"
            disabled={isPending || node.masteryStatus === "locked"}
            onClick={() => runAction("open_notes")}
            type="button"
            variant="secondary"
          >
            <FileText className="mr-1 size-3" /> Notes
          </Button>
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border bg-card/60 p-2 text-center">
      <span className="block text-[9px] uppercase tracking-wider text-muted-foreground">{label}</span>
      <span className="text-xs font-extrabold capitalize text-foreground">{value}</span>
    </div>
  );
}
