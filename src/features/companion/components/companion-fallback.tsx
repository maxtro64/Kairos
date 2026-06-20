import React from "react";
import { type CompanionState, type CompanionSize } from "../companion-types";
import { COMPANION_STATES } from "../companion-config";

interface CompanionFallbackProps {
  state: CompanionState;
  size: CompanionSize;
  className?: string;
}

export function CompanionFallback({ state, size, className }: CompanionFallbackProps) {
  const config = COMPANION_STATES[state] || COMPANION_STATES.idle;
  
  // Custom sizing styles for fallback container
  const sizeClasses = {
    sm: "w-20 h-20 text-xs",
    md: "w-40 h-40 text-sm",
    lg: "w-full h-[350px] text-base",
    hero: "w-full h-[450px] text-lg",
  }[size];

  // Map state to a simplified emoticon/expression
  const getBotExpression = () => {
    switch (state) {
      case "deep_focus":
        return "⚡_⚡";
      case "studying":
        return "✍️_✍️";
      case "thinking":
        return "🧐_❓";
      case "confused":
        return "⊙_☉";
      case "encouraging":
        return "٩(◕‿◕)۶";
      case "celebrating":
        return "＼(≧▽≦)／";
      case "mastery_unlocked":
        return "👑_👑";
      case "challenge_ready":
        return "⚔️_⚔️";
      case "revision_ready":
        return "📖_📖";
      case "sleeping":
        return "💤_💤";
      case "break":
        return "☕_☕";
      default:
        return "●_●";
    }
  };

  return (
    <div
      className={`learnos-card relative flex flex-col items-center justify-center overflow-hidden transition-all duration-500 ${sizeClasses} ${className || ""}`}
      style={{
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.06), 0 0 35px ${config.color}22`,
      }}
      aria-label={`Kairos Study Companion in ${state} mode: ${config.description}`}
      role="img"
    >
      {/* Background grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.005)_1px,transparent_1px)] bg-[size:1.5rem_1.5rem] opacity-30 pointer-events-none" />
      
      {/* Soft state-colored radial glow behind the bot */}
      <div 
        className="absolute size-40 rounded-full blur-[50px] opacity-20 animate-pulse pointer-events-none"
        style={{ backgroundColor: config.color }}
      />

      {/* SVG/CSS Robot Character Body */}
      <div className="relative flex flex-col items-center justify-center animate-bounce duration-1000" style={{ animationDuration: "3s" }}>
        {/* Antenna */}
        <div className="relative flex flex-col items-center">
          <div 
            className="size-3.5 rounded-full border border-white/10 shadow-[0_0_15px_currentColor]"
            style={{ color: config.color, backgroundColor: config.color }}
          />
          <div className="h-4 w-[2px] bg-white/30" />
        </div>

        {/* Head */}
        <div 
          className="relative flex items-center justify-center rounded-2xl border border-white/20 bg-slate-900/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] px-5 py-4 min-w-[90px] text-center"
          style={{ borderColor: `${config.color}50` }}
        >
          {/* Eyes & expression screen */}
          <span 
            className="font-mono font-bold tracking-wider select-none text-transparent bg-clip-text bg-gradient-to-r"
            style={{ 
              backgroundImage: `linear-gradient(to right, ${config.color}, #ffffff)`,
              filter: `drop-shadow(0 0 8px ${config.color})`
            }}
          >
            {getBotExpression()}
          </span>
        </div>

        {/* Neck */}
        <div className="h-1.5 w-6 bg-white/25 rounded-full border border-white/10" />

        {/* Torso */}
        <div 
          className="relative rounded-2xl border border-white/10 bg-slate-900/80 px-6 py-4 min-w-[70px] flex flex-col items-center"
        >
          {/* Energy core */}
          <div 
            className="size-3.5 rounded-full animate-ping opacity-75"
            style={{ backgroundColor: config.color }}
          />
          <div 
            className="size-2 rounded-full absolute mt-[7px]"
            style={{ backgroundColor: config.color, boxShadow: `0 0 10px ${config.color}` }}
          />
        </div>

        {/* Hover ring (magnetic levitation) */}
        <div 
          className="w-16 h-2.5 rounded-full border opacity-50 blur-[1px] animate-pulse mt-1"
          style={{ 
            borderColor: config.color, 
            boxShadow: `0 0 12px ${config.color}`,
            animationDuration: "1.5s"
          }}
        />
      </div>

      {/* Floating details only for larger frames */}
      {size !== "sm" && (
        <div className="absolute bottom-4 left-0 right-0 text-center px-4">
          <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 block">
            Companion Status
          </span>
          <span 
            className="text-[11px] font-bold mt-0.5 inline-block px-2.5 py-0.5 rounded-full border text-xs"
            style={{ 
              color: config.color, 
              borderColor: `${config.color}25`,
              backgroundColor: `${config.color}10` 
            }}
          >
            {state.replace("_", " ")}
          </span>
        </div>
      )}
    </div>
  );
}
