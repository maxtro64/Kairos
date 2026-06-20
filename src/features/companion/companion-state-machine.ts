import { type CompanionState, type CompanionContext } from "./companion-types";

interface StateMachineInput {
  progress?: number; // 0 to 100
  isPaused?: boolean;
  isBreak?: boolean;
  hasConfusion?: boolean;
  context?: CompanionContext;
  challengeStatus?: "idle" | "evaluating" | "passed" | "failed" | "promoted";
  hasRevisionDue?: boolean;
  hasChallengeReady?: boolean;
  isDailyStreakActive?: boolean;
  idleTimeSeconds?: number; // Time since last user action
}

export function getCompanionState(input: StateMachineInput): CompanionState {
  const {
    progress = 0,
    isPaused = false,
    isBreak = false,
    hasConfusion = false,
    context = "dashboard",
    challengeStatus,
    hasRevisionDue = false,
    hasChallengeReady = false,
    isDailyStreakActive = false,
    idleTimeSeconds = 0,
  } = input;

  // 1. Sleeping state for long inactivity (e.g. > 5 minutes of no activity)
  if (idleTimeSeconds >= 300) {
    return "sleeping";
  }

  // 2. Onboarding context
  if (context === "onboarding") {
    return progress >= 100 ? "celebrating" : "encouraging";
  }

  // 3. Focus Timer context
  if (context === "focus") {
    if (hasConfusion) return "confused";
    if (isBreak) return "break";
    if (isPaused) return "idle";

    if (progress === 0) return "preparing";
    if (progress > 0 && progress <= 20) return "studying";
    if (progress > 20 && progress <= 90) return "deep_focus"; // 71-90% has fatigue micro-animation internally
    if (progress > 90 && progress < 100) return "encouraging";
    if (progress >= 100) return "celebrating";
  }

  // 4. Revision context
  if (context === "revision") {
    if (challengeStatus === "evaluating") return "thinking";
    if (challengeStatus === "passed") return "celebrating";
    if (challengeStatus === "failed") return "confused";
    return hasRevisionDue ? "revision_ready" : "thinking";
  }

  // 5. Challenge context
  if (context === "challenge") {
    if (challengeStatus === "promoted") return "mastery_unlocked";
    if (challengeStatus === "evaluating") return "thinking";
    if (challengeStatus === "passed") return "celebrating";
    if (challengeStatus === "failed") return "encouraging"; // support the user on fail
    return "challenge_ready";
  }

  // 6. Dashboard (default) context
  if (context === "dashboard") {
    if (hasRevisionDue) return "revision_ready";
    if (hasChallengeReady) return "challenge_ready";
    if (isDailyStreakActive) return "encouraging";
    return "idle";
  }

  return "idle";
}
