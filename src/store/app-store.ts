import { create } from "zustand";

type AppState = {
  commandMenuOpen: boolean;
  setCommandMenuOpen: (open: boolean) => void;
};

export const useAppStore = create<AppState>((set) => ({
  commandMenuOpen: false,
  setCommandMenuOpen: (commandMenuOpen) => set({ commandMenuOpen }),
}));
