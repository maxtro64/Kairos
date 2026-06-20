"use client";

import { useEffect, useState } from "react";

import type { LearningTreeData, LearningTreeNode as LearningTreeNodeType } from "@/features/learning-tree/types";
import { TreeBranch } from "./tree-branch";
import { TreeNode } from "./tree-node";

export function LearningTree() {
  const [tree, setTree] = useState<LearningTreeData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadTree() {
      try {
        const response = await fetch("/api/learning-tree");
        if (!response.ok) throw new Error("Unable to load learning tree");
        const data = (await response.json()) as { tree: LearningTreeData };
        if (!cancelled) setTree(data.tree);
      } catch (caught) {
        if (!cancelled) setError(caught instanceof Error ? caught.message : "Unable to load tree");
      }
    }

    void loadTree();
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/20 bg-rose-500/5 p-5 text-sm text-rose-200">
        {error}
      </div>
    );
  }

  if (!tree) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Loading learning tree...
      </div>
    );
  }

  if (!tree.roots.length) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Create a goal and roadmap to unlock the learning tree.
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <span className="block text-xs font-extrabold uppercase tracking-wider text-ai">
          Learning Tree
        </span>
        <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
          {tree.averageProgress}% Avg Progress
        </span>
      </div>

      <div className="learnos-scrollbar hidden max-w-full overflow-x-auto overscroll-x-contain pb-3 md:block">
        <div className="flex w-max min-w-full flex-col items-center gap-0 py-4">
          {tree.roots.map((root) => (
            <TreeLevel key={root.id} node={root} />
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3 overflow-hidden md:hidden">
        {tree.roots.map((root) => (
          <MobileNode key={`mobile-${root.id}`} node={root} depth={0} />
        ))}
      </div>
    </div>
  );
}

function TreeLevel({ node }: { node: LearningTreeNodeType }) {
  return (
    <div className="flex flex-col items-center">
      <TreeNode node={node} />
      {node.children.length ? (
        <>
          <TreeBranch className="h-6" orientation="vertical" />
          <div className="flex justify-center gap-6">
            {node.children.map((child) => (
              <TreeLevel key={child.id} node={child} />
            ))}
          </div>
        </>
      ) : null}
    </div>
  );
}

function MobileNode({ node, depth }: { node: LearningTreeNodeType; depth: number }) {
  return (
    <div className="space-y-2" style={{ paddingLeft: Math.min(depth * 12, 48) }}>
      <TreeNode node={node} />
      {node.children.map((child) => (
        <MobileNode key={child.id} node={child} depth={depth + 1} />
      ))}
    </div>
  );
}
