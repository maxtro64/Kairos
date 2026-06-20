"use client";

interface TreeBranchProps {
  orientation?: "vertical" | "horizontal";
  color?: string;
  className?: string;
}

export function TreeBranch({ orientation = "vertical", color = "border-white/10", className }: TreeBranchProps) {
  if (orientation === "horizontal") {
    return <div className={`h-px border-t ${color} w-8 ${className}`} />;
  }
  return <div className={`w-px border-l ${color} h-8 ${className}`} />;
}
