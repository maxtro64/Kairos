import { create } from "zustand";

export type LearningMode = "AI_MENTOR" | "HYBRID" | "SELF_DIRECTED";

interface LearningModeState {
  mode: LearningMode;
  setMode: (mode: LearningMode) => void;
}

export const useLearningModeStore = create<LearningModeState>((set) => ({
  mode: "HYBRID", // Default
  setMode: (mode) => set({ mode }),
}));
