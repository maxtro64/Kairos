import { create } from "zustand";
import { type CompanionState } from "./companion-types";

interface CompanionStore {
  state: CompanionState;
  progress: number;
  isWebGLSupported: boolean | null;
  setCompanionState: (state: CompanionState) => void;
  setCompanionProgress: (progress: number) => void;
  setWebGLSupported: (supported: boolean) => void;
}

export const useCompanionStore = create<CompanionStore>((set) => ({
  state: "idle",
  progress: 0,
  isWebGLSupported: null,
  setCompanionState: (state) => set({ state }),
  setCompanionProgress: (progress) => set({ progress }),
  setWebGLSupported: (supported) => set({ isWebGLSupported: supported }),
}));
