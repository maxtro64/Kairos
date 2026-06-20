"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { cn } from "@/lib/utils";

type FocusCompanionProps = {
  progress: number;
  status: "idle" | "running" | "deep_focus" | "paused" | "break" | "completed";
  className?: string;
};

const ThreeCompanion = dynamic(() => import("./three-companion"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-xs text-white/40">
      Loading companion...
    </div>
  ),
});

export function FocusCompanion({ className, progress, status }: FocusCompanionProps) {
  const [webglSupported] = useState(() => {
    if (typeof window === "undefined" || typeof document === "undefined") return true;

    try {
      const canvas = document.createElement("canvas");
      return Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext("webgl") || canvas.getContext("experimental-webgl")),
      );
    } catch {
      return false;
    }
  });

  return (
    <div
      aria-label={`Focus companion: ${status}, ${progress}%`}
      className={cn(
        "mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-black/40 p-3",
        className,
      )}
    >
      <div className="aspect-[4/3]">
        {webglSupported ? <ThreeCompanion status={status} /> : <StaticCompanion status={status} />}
      </div>
      <p className="mt-2 text-center text-xs capitalize text-gray-400">
        Companion State:{" "}
        <span className="font-bold text-[#7c3aed]">{status.replace("_", " ")}</span> /{" "}
        {progress}%
      </p>
    </div>
  );
}

function StaticCompanion({ status }: { status: string }) {
  const expression =
    status === "completed"
      ? "^_^"
      : status === "paused"
        ? "-_-"
        : status === "break"
          ? "o_o"
          : "._.";

  return (
    <div className="flex h-full items-center justify-center rounded-xl bg-black/30">
      <div className="relative flex size-36 items-center justify-center rounded-full border border-ai/20 bg-ai/10 shadow-[0_0_40px_rgba(124,58,237,0.2)]">
        <div className="relative animate-pulse text-3xl font-extrabold text-[#7c3aed]">
          {expression}
        </div>
      </div>
    </div>
  );
}
