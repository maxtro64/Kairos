export type CompanionState =
  | "idle"
  | "preparing"
  | "studying"
  | "deep_focus"
  | "thinking"
  | "confused"
  | "encouraging"
  | "break"
  | "celebrating"
  | "mastery_unlocked"
  | "challenge_ready"
  | "revision_ready"
  | "sleeping";

export type CompanionSize = "sm" | "md" | "lg" | "hero";

export type CompanionContext = "dashboard" | "focus" | "revision" | "challenge" | "onboarding";

export interface CompanionProps {
  state?: CompanionState;
  progress?: number; // 0 to 100
  context?: CompanionContext;
  size?: CompanionSize;
  showParticles?: boolean;
  interactive?: boolean;
  className?: string;
}
