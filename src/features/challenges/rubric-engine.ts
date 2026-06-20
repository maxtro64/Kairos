import type { ChallengeType } from "@/generated/prisma/client";

export type RubricDimension = "understanding" | "reasoning" | "completeness" | "accuracy";

export type ChallengeRubricItem = {
  criterion: string;
  required: boolean;
  points: number;
  evidenceExpected: string;
  dimension?: RubricDimension;
};

export type AntiCheatPrecheck = {
  flags: string[];
  severe: boolean;
};

const genericAnswers = new Set([
  "i don't know",
  "idk",
  "not sure",
  "it is important",
  "it depends",
  "the concept is useful",
]);

export function normalizeAnswer(answer: string) {
  return answer.toLowerCase().replace(/\s+/g, " ").trim();
}

export function runAntiCheatPrecheck(answer: string, type: ChallengeType): AntiCheatPrecheck {
  const normalized = normalizeAnswer(answer);
  const flags: string[] = [];

  if (normalized.length < 24) flags.push("too short answer");
  if (genericAnswers.has(normalized)) flags.push("generic answer");
  if (/^.{0,20}(is|means|refers to).{0,80}$/.test(normalized)) {
    flags.push("copied definition");
  }
  if (/[=+\-*/^]/.test(answer) && !/(because|means|so|therefore|represents)/i.test(answer)) {
    flags.push("formula without meaning");
  }
  if (
    (type === "application" || type === "feynman_explanation") &&
    !/(example|suppose|imagine|when|if|like|for instance)/i.test(answer)
  ) {
    flags.push("no example");
  }
  if (
    (type === "understanding" || type === "application") &&
    !/(because|why|so|therefore|this happens|the reason)/i.test(answer)
  ) {
    flags.push("no causal explanation");
  }
  if (
    type === "cross_subject_connection" &&
    !/(and|across|similar|connect|relate|same idea|both)/i.test(answer)
  ) {
    flags.push("does not mention both domains");
  }

  return {
    flags,
    severe:
      flags.includes("too short answer") ||
      flags.includes("generic answer") ||
      flags.includes("formula without meaning"),
  };
}

export function requiredRubricMet(
  rubric: ChallengeRubricItem[],
  results: Array<{ criterion: string; met: boolean }>,
) {
  return rubric
    .filter((item) => item.required)
    .every((item) => results.some((result) => result.criterion === item.criterion && result.met));
}

export function calculateRubricDimensionScores(
  rubric: ChallengeRubricItem[],
  results: Array<{ criterion: string; pointsEarned?: number; pointsPossible?: number; met: boolean }>,
) {
  const dimensions: RubricDimension[] = ["understanding", "reasoning", "completeness", "accuracy"];
  return Object.fromEntries(
    dimensions.map((dimension) => {
      const items = rubric.filter((item) => item.dimension === dimension);
      if (items.length === 0) return [dimension, null];

      const possible = items.reduce((sum, item) => sum + item.points, 0);
      const earned = items.reduce((sum, item) => {
        const result = results.find((candidate) => candidate.criterion === item.criterion);
        if (!result) return sum;
        if (typeof result.pointsEarned === "number" && typeof result.pointsPossible === "number") {
          return sum + (result.pointsEarned / Math.max(result.pointsPossible, 1)) * item.points;
        }
        return sum + (result.met ? item.points : 0);
      }, 0);

      return [dimension, Math.round((earned / Math.max(possible, 1)) * 100)];
    }),
  ) as Record<RubricDimension, number | null>;
}

export function deterministicPass(input: {
  score: number;
  confidence: number;
  minimumPassingScore: number;
  rubric: ChallengeRubricItem[];
  rubricResults: Array<{ criterion: string; pointsEarned?: number; pointsPossible?: number; met: boolean }>;
  antiCheatFlags: string[];
  precheck: AntiCheatPrecheck;
}) {
  if (input.score < input.minimumPassingScore) return false;
  if (input.confidence < 70) return false;
  if (!requiredRubricMet(input.rubric, input.rubricResults)) return false;
  if (input.precheck.severe) return false;
  if (input.antiCheatFlags.some((flag) => /copied|contradiction|irrelevant|avoids/i.test(flag))) {
    return false;
  }
  const dimensionScores = calculateRubricDimensionScores(input.rubric, input.rubricResults);
  if (
    Object.values(dimensionScores).some(
      (score) => typeof score === "number" && score < 55,
    )
  ) {
    return false;
  }
  return true;
}
