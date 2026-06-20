import { describe, expect, it } from "vitest";

import {
  calculateRubricDimensionScores,
  deterministicPass,
  requiredRubricMet,
  runAntiCheatPrecheck,
} from "@/features/challenges/rubric-engine";

const rubric = [
  {
    criterion: "Explains why",
    dimension: "reasoning" as const,
    required: true,
    points: 50,
    evidenceExpected: "causal explanation",
  },
  {
    criterion: "Gives example",
    dimension: "completeness" as const,
    required: true,
    points: 50,
    evidenceExpected: "new example",
  },
];

describe("rubric engine", () => {
  it("rejects empty or vague answers before AI can overrate them", () => {
    const precheck = runAntiCheatPrecheck("idk", "understanding");
    expect(precheck.severe).toBe(true);
    expect(precheck.flags).toContain("too short answer");
  });

  it("flags formula-only answers as severe for understanding", () => {
    const precheck = runAntiCheatPrecheck("f(x)=mx+b", "understanding");
    expect(precheck.flags).toContain("formula without meaning");
    expect(precheck.severe).toBe(true);
  });

  it("requires all required rubric criteria", () => {
    expect(
      requiredRubricMet(rubric, [
        { criterion: "Explains why", met: true },
        { criterion: "Gives example", met: false },
      ]),
    ).toBe(false);
  });

  it("calculates dimension scores for assessment audit", () => {
    const scores = calculateRubricDimensionScores(rubric, [
      {
        criterion: "Explains why",
        pointsEarned: 50,
        pointsPossible: 50,
        met: true,
      },
      {
        criterion: "Gives example",
        pointsEarned: 25,
        pointsPossible: 50,
        met: false,
      },
    ]);

    expect(scores.reasoning).toBe(100);
    expect(scores.completeness).toBe(50);
  });

  it("deterministic guards override weak AI pass", () => {
    const precheck = runAntiCheatPrecheck("This is useful.", "understanding");
    expect(
      deterministicPass({
        score: 95,
        confidence: 92,
        minimumPassingScore: 70,
        rubric,
        rubricResults: rubric.map((item) => ({ criterion: item.criterion, met: true })),
        antiCheatFlags: [],
        precheck,
      }),
    ).toBe(false);
  });

  it("passes strong evidence with rubric and confidence", () => {
    const precheck = runAntiCheatPrecheck(
      "Because the gradient points toward steepest increase, if the loss rises in that direction, we step opposite it. For example, in linear regression it tells us how to adjust weights to reduce error.",
      "application",
    );

    expect(
      deterministicPass({
        score: 88,
        confidence: 84,
        minimumPassingScore: 70,
        rubric,
        rubricResults: rubric.map((item) => ({ criterion: item.criterion, met: true })),
        antiCheatFlags: [],
        precheck,
      }),
    ).toBe(true);
  });
});
