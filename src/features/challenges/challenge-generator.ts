import type { ChallengeType } from "@/generated/prisma/client";

import { aiModels } from "@/features/ai/gemini";
import { challengeTypeMeta } from "@/features/challenges/types";
import { aiChallengeSchema } from "@/features/challenges/validation";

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
          temperature: 0.4,
          topP: 0.9,
          maxOutputTokens: 1400,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!response.ok) throw new Error("Gemini challenge request failed");
  const body = (await response.json()) as GeminiGenerateResponse;
  const raw = body.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!raw) throw new Error("Gemini returned an empty challenge response");
  return JSON.parse(raw) as unknown;
}

function fallbackConceptsFromContext(context: unknown) {
  const raw = JSON.stringify(context);
  const matches = raw
    .match(/[A-Za-z][A-Za-z0-9-]{2,}/g)
    ?.filter((word) => !["title", "status", "notes", "null", "true", "false"].includes(word.toLowerCase()));

  return [...new Set(matches ?? [])].slice(0, 4);
}

function fallbackChallenge(context: unknown, type: ChallengeType) {
  const meta = challengeTypeMeta[type];
  const concepts = fallbackConceptsFromContext(context);
  const targetConcept = concepts[0] ?? "the current concept";
  const promptByType: Record<ChallengeType, string> = {
    recall: `Without looking at your notes, explain the core idea behind ${targetConcept} in your own words and give one concrete example.`,
    understanding: `Explain why ${targetConcept} works. Use an example, then name one common mistake a learner might make.`,
    application: `Apply ${targetConcept} to a new study situation. Show the steps you would take and why each step matters.`,
    cross_subject_connection: `Connect ${targetConcept} to another subject or roadmap. Explain what stays the same and what changes.`,
    feynman_explanation: `Teach ${targetConcept} to a beginner in simple language. Avoid jargon unless you explain it.`,
    retention: `Prove you still remember ${targetConcept}: explain it from memory, then add one example and one warning sign.`,
  };

  return aiChallengeSchema.parse({
    title: `${meta.label}: ${targetConcept}`,
    prompt: promptByType[type],
    challengeType: type,
    difficulty: type === "recall" ? 2 : type === "retention" ? 4 : 3,
    concepts,
    expectedEvidence: [
      "Uses their own words instead of copying a definition",
      "Includes a concrete example or application",
      "Explains why the concept works or when it matters",
    ],
    rubric: [
      {
        criterion: "Own-word explanation",
        dimension: "understanding",
        required: true,
        points: 25,
        evidenceExpected: "Clear explanation in the student's own words",
      },
      {
        criterion: "Concrete example",
        dimension: "completeness",
        required: true,
        points: 25,
        evidenceExpected: "A relevant example connected to the concept",
      },
      {
        criterion: "Reasoning",
        dimension: "reasoning",
        required: true,
        points: 25,
        evidenceExpected: "Shows why the idea works, not just what it is",
      },
      {
        criterion: "Accuracy",
        dimension: "accuracy",
        required: true,
        points: 25,
        evidenceExpected: "No major contradiction or incorrect claim",
      },
    ],
    antiCheatSignals: ["too vague", "copied definition", "no example"],
    idealAnswerOutline: [
      "State the idea simply",
      "Give one example",
      "Explain why the example proves understanding",
    ],
    minimumPassingScore: 70,
  });
}

export async function generateStructuredChallenge(context: unknown, type: ChallengeType) {
  const meta = challengeTypeMeta[type];
  const prompt = `
Create one Kairos mastery challenge.

Type: ${meta.label}
Goal: prove understanding from notes, not quiz memorization.

Return strict JSON:
{
  "title": "short title",
  "prompt": "challenge prompt",
  "challengeType": "${type}",
  "difficulty": 1-5,
  "concepts": ["concept tags"],
  "expectedEvidence": ["evidence a strong answer must show"],
  "rubric": [
    {
      "criterion": "criterion name",
      "dimension": "understanding | reasoning | completeness | accuracy",
      "required": true,
      "points": 30,
      "evidenceExpected": "specific evidence expected"
    }
  ],
  "antiCheatSignals": ["too vague", "copied definition", "no example"],
  "idealAnswerOutline": ["outline item"],
  "minimumPassingScore": 70
}

Context:
${JSON.stringify(context, null, 2)}
`;

  try {
    return aiChallengeSchema.parse(await generateJson(prompt));
  } catch {
    return fallbackChallenge(context, type);
  }
}
