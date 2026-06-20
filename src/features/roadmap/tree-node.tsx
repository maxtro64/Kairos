"use client";

import { useState } from "react";

import type { LearningTreeNode, LearningTreeNodeState } from "@/features/learning-tree/types";
import { cn } from "@/lib/utils";
import { TreePopover } from "./tree-popover";

interface TreeNodeProps {
  node: LearningTreeNode;
}

const stateMeta: Record<LearningTreeNodeState, { text: string; className: string }> = {
  learning: {
    text: "Learning",
    className: "border-ai bg-ai/10 text-ai",
  },
  available: {
    text: "Available",
    className: "border-revision bg-revision/10 text-revision",
  },
  weak: {
    text: "Weak",
    className: "border-rose-500 bg-rose-500/10 text-rose-400",
  },
  revision_due: {
    text: "Revise",
    className: "border-purple-400 bg-purple-400/10 text-purple-300",
  },
  challenge_ready: {
    text: "Challenge",
    className: "border-orange-500 bg-orange-500/10 text-orange-400",
  },
  mastered: {
    text: "Mastered",
    className: "border-emerald-500 bg-emerald-500/10 text-emerald-400",
  },
  locked: {
    text: "Locked",
    className: "border-border bg-secondary text-muted-foreground",
  },
};

export function TreeNode({ node }: TreeNodeProps) {
  const [showPopover, setShowPopover] = useState(false);
  const meta = stateMeta[node.masteryStatus];
  const locked = node.masteryStatus === "locked";

  return (
    <div className="relative inline-block max-w-full">
      <button
        className={cn(
          "w-full max-w-[12rem] rounded-xl border p-3.5 text-left transition-all duration-300 md:w-48",
          locked
            ? "cursor-pointer border-border bg-secondary/70 opacity-75 hover:border-muted-foreground/40"
            : "cursor-pointer border-border bg-card hover:border-ai/40 hover:shadow-[0_0_15px_rgba(124,58,237,0.15)]",
        )}
        aria-expanded={showPopover}
        onClick={() => setShowPopover(!showPopover)}
        type="button"
      >
        <div className="flex items-start justify-between gap-2">
          <span className={cn("inline-block max-w-full truncate rounded-md border px-1.5 py-1 text-[9px] font-extrabold uppercase tracking-wider", meta.className)}>
            {meta.text}
          </span>
          <span className="font-mono text-[10px] font-extrabold text-muted-foreground">
            {node.progress}%
          </span>
        </div>
        <h4 className="mt-2.5 truncate text-xs font-bold text-foreground">{node.title}</h4>
        <div className="mt-2 flex items-center justify-between gap-2 text-[9px] font-semibold uppercase tracking-wider text-subtle-foreground">
          <span>{node.type}</span>
          <span>{node.confidenceScore}% conf</span>
        </div>
        {node.blockerReason ? (
          <p className="mt-2 line-clamp-2 text-[10px] leading-4 text-muted-foreground">
            {node.blockerReason}
          </p>
        ) : null}
      </button>

      {showPopover ? (
        <div className="absolute bottom-full left-1/2 z-50 mb-2 max-w-[calc(100vw-2rem)] -translate-x-1/2">
          <TreePopover node={node} onClose={() => setShowPopover(false)} />
        </div>
      ) : null}
    </div>
  );
}
