import type { ChallengeType } from "@/generated/prisma/client";

import { buildRevisionContext } from "@/features/ai/context-builder";
import { aiModels } from "@/features/ai/gemini";
import {
  calculateRubricDimensionScores,
  deterministicPass,
  runAntiCheatPrecheck,
  type ChallengeRubricItem,
} from "@/features/challenges/rubric-engine";
import { aiEvaluationSchema } from "@/features/challenges/validation";

type GeminiGenerateResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

async function generateJson(prompt: string) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured");
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${aiModels.flash}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.15,
          topP: 0.85,
          maxOutputTokens: 1600,
          responseMimeType: "application/json",
        },
      }),
    },
  );
  if (!response.ok) throw new Error("Gemini challenge evaluation failed");
  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned an empty evaluation response");
  return JSON.parse(raw) as unknown;
}

async function evaluateWithRetry(prompt: string) {
  try {
    return aiEvaluationSchema.parse(await generateJson(prompt));
  } catch {
    return aiEvaluationSchema.parse(await generateJson(`${prompt}\n\nPrevious JSON was invalid. Return valid JSON only.`));
  }
}

function evaluateWithoutProvider(input: {
  expectedEvidence: string[];
  rubric: ChallengeRubricItem[];
  minimumPassingScore: number;
  answer: string;
  type: ChallengeType;
}) {
  const precheck = runAntiCheatPrecheck(input.answer, input.type);
  const normalizedAnswer = input.answer.toLowerCase();
  const answerWords = normalizedAnswer.match(/[a-z0-9]+/g) ?? [];
  const uniqueWords = new Set(answerWords);
  const hasExample = /\b(example|for example|such as|instance|when|because)\b/i.test(input.answer);
  const hasReasoning = /\b(because|why|therefore|so that|means|works|helps)\b/i.test(input.answer);
  const hasOwnWords = uniqueWords.size >= 14 && input.answer.trim().length >= 80;
  const hasAccuracySignal = !/\b(always|never|only|guarantees)\b/i.test(input.answer) || hasReasoning;

  const rubricResults = input.rubric.map((item) => {
    const evidenceText = item.evidenceExpected.toLowerCase();
    const keywordMatches = evidenceText
      .match(/[a-z][a-z0-9-]{3,}/g)
      ?.filter((keyword) => normalizedAnswer.includes(keyword)).length ?? 0;
    const met =
      keywordMatches > 0 ||
      (item.criterion.toLowerCase().includes("example") && hasExample) ||
      (item.criterion.toLowerCase().includes("reason") && hasReasoning) ||
      (item.criterion.toLowerCase().includes("own") && hasOwnWords) ||
      (item.dimension === "accuracy" && hasAccuracySignal);

    return {
      criterion: item.criterion,
      dimension: item.dimension,
      pointsEarned: met ? item.points : Math.round(item.points * 0.25),
      pointsPossible: item.points,
      met,
      evidenceFound: met ? "Answer includes relevant evidence for this criterion." : "",
      missingEvidence: met ? "" : item.evidenceExpected,
      comment: met ? "Present." : "Needs clearer evidence.",
    };
  });

  const totalPossible = rubricResults.reduce((sum, item) => sum + item.pointsPossible, 0) || 1;
  const earned = rubricResults.reduce((sum, item) => sum + item.pointsEarned, 0);
  const score = Math.min(100, Math.round((earned / totalPossible) * 100));
  const confidenceScore = Math.max(
    0,
    Math.min(100, score - precheck.flags.length * 12 + (hasExample ? 5 : 0) + (hasReasoning ? 5 : 0)),
  );
  const antiCheatFlags = [...precheck.flags];
  const passed = deterministicPass({
    score,
    confidence: confidenceScore,
    minimumPassingScore: input.minimumPassingScore,
    rubric: input.rubric,
    rubricResults,
    antiCheatFlags,
    precheck,
  });
  const missingEvidence = rubricResults
    .filter((item) => !item.met)
    .map((item) => item.missingEvidence || item.criterion)
    .filter(Boolean);
  const dimensionScores = calculateRubricDimensionScores(input.rubric, rubricResults);

  return aiEvaluationSchema.parse({
    score,
    passed,
    confidenceScore,
    rubricResults,
    evidenceGenerated: rubricResults
      .filter((item) => item.met)
      .map((item) => item.criterion),
    missingEvidence,
    weakConcepts: missingEvidence.slice(0, 3),
    antiCheatFlags,
    failedAreas: missingEvidence.slice(0, 3),
    feedback: passed
      ? "Good - this answer shows usable understanding with evidence."
      : "Close - here is the small thing you missed: add clearer reasoning and a concrete example.",
    evaluationReasoning: `Fallback evaluator scored rubric evidence, anti-cheat signals, and dimensions: understanding ${dimensionScores.understanding ?? "n/a"}, reasoning ${dimensionScores.reasoning ?? "n/a"}, completeness ${dimensionScores.completeness ?? "n/a"}, accuracy ${dimensionScores.accuracy ?? "n/a"}.`,
    revisionSuggestion:
      missingEvidence[0] ?? "Review the concept and explain it once more with a concrete example.",
    recommendedRevision:
      missingEvidence[0] ?? "Review the concept and explain it once more with a concrete example.",
    nextChallengeType: passed ? "application" : "understanding",
    retryAfterMinutes: passed ? 0 : 30,
  });
}

export async function evaluateStructuredChallenge(input: {
  context: Awaited<ReturnType<typeof buildRevisionContext>>;
  challengePrompt: string;
  expectedEvidence: string[];
  rubric: ChallengeRubricItem[];
  minimumPassingScore: number;
  answer: string;
  type: ChallengeType;
}) {
  const precheck = runAntiCheatPrecheck(input.answer, input.type);
  const prompt = `
You are Kairos Challenge Judge. Be strict but fair.

Judge evidence only. Never upgrade mastery directly.

If wrong: "Not quite — the missing piece is..."
If partial: "Close — you got the core idea, but missed..."
If strong: "Good — this proves you understand..."

Challenge type: ${input.type}
Minimum passing score: ${input.minimumPassingScore}
Prompt:
${input.challengePrompt}

Rubric:
${JSON.stringify(input.rubric)}

Expected evidence:
${JSON.stringify(input.expectedEvidence)}

Precheck flags:
${JSON.stringify(precheck.flags)}

Student answer:
${input.answer}

Context:
${JSON.stringify(input.context, null, 2)}

Return strict JSON:
{
  "score": 0-100,
  "confidenceScore": 0-100,
  "passed": true,
  "rubricResults": [
    {
      "criterion": "criterion",
      "pointsEarned": 0,
      "pointsPossible": 30,
      "met": false,
      "evidenceFound": "",
      "missingEvidence": ""
    }
  ],
  "evidenceGenerated": ["specific evidence found"],
  "missingEvidence": ["specific missing evidence"],
  "weakConcepts": ["weak concept"],
  "antiCheatFlags": ["too vague"],
  "failedAreas": ["failed area"],
  "feedback": "concise feedback",
  "evaluationReasoning": "brief strict reasoning",
  "revisionSuggestion": "exact target to revise",
  "recommendedRevision": "exact target to revise",
  "nextChallengeType": "next challenge type",
  "retryAfterMinutes": 30
}
`;

  const ai = await evaluateWithRetry(prompt).catch(() =>
    evaluateWithoutProvider({
      expectedEvidence: input.expectedEvidence,
      rubric: input.rubric,
      minimumPassingScore: input.minimumPassingScore,
      answer: input.answer,
      type: input.type,
    }),
  );
  const antiCheatFlags = [...new Set([...precheck.flags, ...ai.antiCheatFlags])];
  const passed = deterministicPass({
    score: ai.score,
    confidence: ai.confidenceScore,
    minimumPassingScore: input.minimumPassingScore,
    rubric: input.rubric,
    rubricResults: ai.rubricResults,
    antiCheatFlags,
    precheck,
  });

  return {
    ...ai,
    passed,
    antiCheatFlags,
    failedAreas: ai.failedAreas.length ? ai.failedAreas : ai.missingEvidence,
    revisionSuggestion: ai.recommendedRevision || ai.revisionSuggestion,
  };
}
