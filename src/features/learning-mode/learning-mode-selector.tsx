"use client";

import { Brain, User, Zap } from "lucide-react";
import { LearningMode, useLearningModeStore } from "./learning-mode-store";

interface LearningModeSelectorProps {
  onSelect?: (mode: LearningMode) => void;
}

export function LearningModeSelector({ onSelect }: LearningModeSelectorProps) {
  const { mode: currentMode, setMode } = useLearningModeStore();

  const handleSelect = (mode: LearningMode) => {
    setMode(mode);
    if (onSelect) {
      onSelect(mode);
    }
  };

  const modesList = [
    {
      id: "AI_MENTOR" as LearningMode,
      title: "AI Mentor",
      description: "AI generates roadmaps, missions, revision, and challenges.",
      icon: Brain,
      color: "text-ai border-ai/30 bg-ai/5 hover:bg-ai/10",
      activeColor: "border-ai bg-ai/20 shadow-[0_0_15px_rgba(168,85,247,0.3)] text-foreground",
    },
    {
      id: "HYBRID" as LearningMode,
      title: "Hybrid (Recommended)",
      description: "User controls the primary roadmap, AI recommends challenges and reviews.",
      icon: Zap,
      color: "text-revision border-revision/30 bg-revision/5 hover:bg-revision/10",
      activeColor: "border-revision bg-revision/20 shadow-[0_0_15px_rgba(6,182,212,0.3)] text-foreground",
    },
    {
      id: "SELF_DIRECTED" as LearningMode,
      title: "Self Directed",
      description: "User creates and manages everything manually, no AI recommendations.",
      icon: User,
      color: "text-muted-foreground border-border bg-secondary/40 hover:bg-secondary",
      activeColor: "border-border bg-secondary shadow-[0_0_15px_rgba(156,163,175,0.18)] text-foreground",
    },
  ];

  return (
    <div className="space-y-4">
      <span className="learnos-form-label pl-1">
        How would you like to learn?
      </span>
      <div className="grid gap-3 sm:grid-cols-3">
        {modesList.map((m) => {
          const Icon = m.icon;
          const isActive = currentMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleSelect(m.id)}
              className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-300 ${
                isActive ? m.activeColor : `${m.color} text-muted-foreground`
              }`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon className="size-5 shrink-0" />
                <span className="text-sm font-extrabold">{m.title}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{m.description}</p>
            </button>
          );
        })}
      </div>
      <input type="hidden" name="learningMode" value={currentMode} />
    </div>
  );
}
