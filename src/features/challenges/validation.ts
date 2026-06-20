import { z } from "zod";

export const challengeTypeSchema = z.enum([
  "recall",
  "understanding",
  "application",
  "cross_subject_connection",
  "feynman_explanation",
  "retention",
]);

export const generateChallengeSchema = z.object({
  subtaskId: z.string().min(1),
  type: challengeTypeSchema,
});

export const submitChallengeSchema = z.object({
  answer: z.string().trim().min(8).max(8000),
});

export const aiChallengeSchema = z.object({
  title: z.string().trim().min(1).max(160).default("Challenge"),
  prompt: z.string().trim().min(1),
  challengeType: z.string().trim().min(1).optional(),
  difficulty: z.number().int().min(1).max(5).default(3),
  concepts: z.array(z.string().trim().min(1)).max(8).default([]),
  expectedEvidence: z.array(z.string().trim().min(1)).min(2).max(6),
  rubric: z
    .array(
      z.object({
        criterion: z.string().trim().min(1),
        dimension: z
          .enum(["understanding", "reasoning", "completeness", "accuracy"])
          .optional(),
        required: z.boolean().default(true),
        points: z.number().int().min(1).max(100),
        evidenceExpected: z.string().trim().min(1),
      }),
    )
    .min(2)
    .max(6),
  antiCheatSignals: z.array(z.string().trim().min(1)).max(10).default([]),
  idealAnswerOutline: z.array(z.string().trim().min(1)).max(8).default([]),
  minimumPassingScore: z.number().int().min(50).max(95).default(70),
});

export const aiEvaluationSchema = z.object({
  score: z.number().int().min(0).max(100),
  passed: z.boolean(),
  confidenceScore: z.number().int().min(0).max(100).default(60),
  rubricResults: z
    .array(
      z.object({
        criterion: z.string().trim().min(1),
        pointsEarned: z.number().min(0).max(100).default(0),
        pointsPossible: z.number().min(1).max(100).default(1),
        met: z.boolean(),
        evidenceFound: z.string().trim().max(500).default(""),
        missingEvidence: z.string().trim().max(500).default(""),
        comment: z.string().trim().max(400).default(""),
      }),
    )
    .max(8)
    .default([]),
  feedback: z.string().trim().min(1).max(1200),
  evaluationReasoning: z.string().trim().min(1).max(1500).default("No reasoning provided."),
  evidenceGenerated: z.array(z.string().trim().min(1)).max(8).default([]),
  missingEvidence: z.array(z.string().trim().min(1)).max(8).default([]),
  weakConcepts: z.array(z.string().trim().min(1)).max(8).default([]),
  antiCheatFlags: z.array(z.string().trim().min(1)).max(10).default([]),
  failedAreas: z.array(z.string().trim().min(1)).max(6).default([]),
  revisionSuggestion: z.string().trim().min(1).max(800),
  recommendedRevision: z.string().trim().max(800).optional(),
  nextChallengeType: z.string().trim().max(80).optional(),
  retryAfterMinutes: z.number().int().min(0).max(10080).default(30),
});
