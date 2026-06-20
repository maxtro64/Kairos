import type { ChallengeType, MasteryBelt } from "@/generated/prisma/client";

export const challengeTypes = [
  "recall",
  "understanding",
  "application",
  "cross_subject_connection",
  "feynman_explanation",
  "retention",
] as const satisfies ChallengeType[];

export const beltOrder = [
  "white",
  "yellow",
  "orange",
  "green",
  "blue",
  "purple",
  "red",
  "black",
] as const satisfies MasteryBelt[];

export const challengeTypeMeta: Record<
  ChallengeType,
  { label: string; description: string; beltTarget: MasteryBelt }
> = {
  recall: {
    label: "Recall Challenge",
    description: "Pull the idea from memory without looking.",
    beltTarget: "orange",
  },
  understanding: {
    label: "Understanding Challenge",
    description: "Explain why it works, not just what it is.",
    beltTarget: "green",
  },
  application: {
    label: "Application Challenge",
    description: "Use the idea in a new situation.",
    beltTarget: "blue",
  },
  cross_subject_connection: {
    label: "Cross-Subject Connection",
    description: "Connect this idea to another domain.",
    beltTarget: "purple",
  },
  feynman_explanation: {
    label: "Feynman Explanation",
    description: "Teach it simply enough that gaps become obvious.",
    beltTarget: "purple",
  },
  retention: {
    label: "Retention Challenge",
    description: "Prove the idea still holds after time has passed.",
    beltTarget: "red",
  },
};

export const beltMeta: Record<MasteryBelt, { label: string; description: string }> = {
  white: { label: "White", description: "Not started" },
  yellow: { label: "Yellow", description: "Studied" },
  orange: { label: "Orange", description: "Basic recall passed" },
  green: { label: "Green", description: "Understanding challenge passed" },
  blue: { label: "Blue", description: "Application challenge passed" },
  purple: { label: "Purple", description: "Can explain simply" },
  red: { label: "Red", description: "Retained after time" },
  black: { label: "Black", description: "Mastered" },
};
