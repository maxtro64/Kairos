import React from "react";
import { Sparkles } from "lucide-react";
import { type CompanionSize } from "../companion-types";

interface CompanionLoaderProps {
  size: CompanionSize;
}

export function CompanionLoader({ size }: CompanionLoaderProps) {
  const sizeClasses = {
    sm: "w-20 h-20 text-xs",
    md: "w-40 h-40 text-sm",
    lg: "w-full h-[350px] text-base",
    hero: "w-full h-[450px] text-lg",
  }[size];

  return (
    <div 
      className={`learnos-card flex flex-col items-center justify-center animate-pulse ${sizeClasses}`}
    >
      <div className="flex flex-col items-center gap-3">
        <Sparkles className="size-6 text-ai animate-spin" style={{ animationDuration: "3s" }} />
        {size !== "sm" && (
          <span className="text-xs tracking-wider text-white/40 uppercase font-medium">
            Calibrating Dojo...
          </span>
        )}
      </div>
    </div>
  );
}
