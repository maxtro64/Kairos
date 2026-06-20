import type { ChallengeType } from "@/generated/prisma/client";

import { buildRevisionContext } from "@/features/ai/context-builder";
import { evaluateStructuredChallenge } from "@/features/challenges/challenge-evaluator";
import { generateStructuredChallenge } from "@/features/challenges/challenge-generator";
import type { ChallengeRubricItem } from "@/features/challenges/rubric-engine";

export async function generateAIChallenge(
  context: Awaited<ReturnType<typeof buildRevisionContext>>,
  type: ChallengeType,
) {
  return generateStructuredChallenge(context, type);
}

export async function evaluateAIChallenge(input: {
  context: Awaited<ReturnType<typeof buildRevisionContext>>;
  challengePrompt: string;
  expectedEvidence: string[];
  rubric: ChallengeRubricItem[];
  minimumPassingScore: number;
  answer: string;
  type: ChallengeType;
}) {
  return evaluateStructuredChallenge(input);
}
