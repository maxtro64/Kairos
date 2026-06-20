import type { RevisionMode } from "@/generated/prisma/client";

import { buildRevisionContext, type RevisionContext } from "@/features/ai/context-builder";
import { generateGeminiRevision, aiModels } from "@/features/ai/gemini";
import { aiRevisionResponseSchema } from "@/features/ai/validation";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

function modeInstruction(mode: RevisionMode) {
  if (mode === "quick_refresh") {
    return "Mode: Quick Refresh. Keep it to a tight 5-minute refresh with one key analogy, one correction target, and one recall question.";
  }

  if (mode === "guided_revision") {
    return "Mode: Guided Revision. Build a 15-20 minute guided path with short explanations and active recall.";
  }

  return "Mode: Deep Dive. Diagnose the concept deeply, but still stay concise and personal.";
}

function buildPrompt(input: {
  context: RevisionContext;
  mode: RevisionMode;
  userMessage: string;
  chatHistory: Array<{ role: string; content: string; recallQuestion: string | null }>;
}) {
  return `
You are Kairos AI Revision Companion.
You are NOT a generic chatbot.
You are a friendly senior student helping the learner revise precisely.

Tone and rules:
- friendly senior student tone
- concise
- no textbook-style explanations
- maximum 3 sentences per concept
- use analogies before definitions
- reference the user's own notes
- ask one recall question after explaining
- generate one MCQ, one short-answer prompt, one explain-to-teacher prompt, and one application prompt
- prioritize weakAreaPriority, failed challenge areas, low-quality sessions, and confusion flags
- recommend the next challenge type only after the recall question
- do not repeat analogies already listed in previousMemory unless they worked well
- if the user is wrong, say exactly: "close — here is the small thing you missed"
- do not invent notes or past sessions
- be personal and specific to this subtask
- follow this learning flow: Detect Weak Area -> Explain Concept -> Give Analogy -> Ask Recall Question -> Evaluate Answer -> Recommend Challenge
- choose recall questions from failed challenges, weak concepts, or retention due concepts
- challengeRecommendation must be one of: Easy Challenge, Medium Challenge, Retention Challenge, Application Challenge

${modeInstruction(input.mode)}

Student context:
${JSON.stringify(input.context, null, 2)}

Recent chat:
${JSON.stringify(input.chatHistory.slice(-8), null, 2)}

Student message:
${input.userMessage}

Return strict JSON only:
{
  "reply": "Personal revision response. Keep it concise.",
  "concept": "specific concept being revised",
  "confidenceLevel": 0-100,
  "understandingLevel": 0-100,
  "keyConcepts": ["3-5 short concept labels the student must understand"],
  "explanation": "Short explanation grounded in the student's notes.",
  "analogy": "One personalized analogy.",
  "commonMistake": "The mistake this student is likely making.",
  "recallQuestion": "One recall question the student should answer next.",
  "expectedAnswer": "What a strong answer should include.",
  "practiceTask": "A compact practice block the student can do now.",
  "practiceSet": {
    "mcq": {
      "question": "One targeted multiple-choice question",
      "options": ["A", "B", "C", "D"],
      "answer": "Correct option text",
      "why": "Why that option is correct"
    },
    "shortAnswer": "One short-answer question",
    "explainToTeacher": "One teach-back prompt",
    "application": "One application question"
  },
  "challengeRecommendation": "The next challenge type and why.",
  "revisionPriority": 0-100,
  "conceptTags": ["short concept tags"],
  "analogiesUsed": ["analogy labels actually used"],
  "summaryDraft": "A compact summary of what was revised and what remains weak."
}
`;
}

function formatPracticeSet(input: {
  mcq: {
    question: string;
    options: string[];
    answer: string;
    why: string;
  };
  shortAnswer: string;
  explainToTeacher: string;
  application: string;
}) {
  return [
    `MCQ: ${input.mcq.question}`,
    `Options: ${input.mcq.options.join(" | ")}`,
    `Answer: ${input.mcq.answer} - ${input.mcq.why}`,
    `Short answer: ${input.shortAnswer}`,
    `Teach-back: ${input.explainToTeacher}`,
    `Application: ${input.application}`,
  ].join("\n");
}

export function createFallbackRevision(context: RevisionContext) {
  const topSignal = context.weakAreaPriority.prioritySignals[0];
  const topConcept =
    context.weakAreaPriority.lowConfidenceConcepts[0]?.label ??
    topSignal?.label ??
    context.hierarchy.subtask;
  const confidence =
    context.weakAreaPriority.lowConfidenceConcepts[0]?.confidenceScore ?? context.understandingLevel.progress;
  const understanding =
    context.weakAreaPriority.lowConfidenceConcepts[0]?.understandingScore ??
    context.understandingLevel.progress;
  const explanation =
    context.notes[0]?.excerpt.slice(0, 420) ||
    `${topConcept} needs a quick repair pass. Start by explaining the idea in your own words, then prove it with one example.`;
  const challengeRecommendation = context.weakAreaPriority.recommendedChallenge;
  const practiceSet = {
    mcq: {
      question: `Which answer best proves understanding of ${topConcept}?`,
      options: [
        "Repeating the definition from memory",
        "Giving an example and explaining why it works",
        "Saying the concept feels familiar",
        "Skipping the weak part and moving on",
      ],
      answer: "Giving an example and explaining why it works",
      why: "Kairos treats evidence plus reasoning as stronger than recognition.",
    },
    shortAnswer: `In 2-3 lines, explain the weakest part of ${topConcept}.`,
    explainToTeacher: `Teach ${topConcept} to a younger student without using textbook words.`,
    application: `Use ${topConcept} in one new example and mark the exact step that proves understanding.`,
  };

  return aiRevisionResponseSchema.parse({
    reply: `${topConcept} is the best revision target right now. ${explanation}`,
    concept: topConcept,
    confidenceLevel: Math.max(0, Math.min(100, confidence ?? 45)),
    understandingLevel: Math.max(0, Math.min(100, understanding ?? 45)),
    keyConcepts: [
      topConcept,
      ...(context.weakAreaPriority.weakAreas.length
        ? context.weakAreaPriority.weakAreas.slice(0, 3)
        : ["core mechanic", "example", "common mistake"]),
    ].slice(0, 5),
    explanation,
    analogy:
      "Treat this like a loose screw in a machine: one small weak part can make the whole idea wobble.",
    commonMistake: topSignal?.reason ?? "The idea may feel familiar without being provable yet.",
    recallQuestion: `Explain ${topConcept} without looking at your notes, then give one example.`,
    expectedAnswer: "A strong answer explains the idea, why it works, and one concrete example.",
    practiceTask: formatPracticeSet(practiceSet),
    practiceSet,
    challengeRecommendation,
    revisionPriority: topSignal?.priority ?? 70,
    conceptTags: [topConcept],
    analogiesUsed: ["loose screw"],
    summaryDraft: `${topConcept} was selected from the highest-priority weak-area signals.`,
  });
}

function practiceTaskForStorage(ai: ReturnType<typeof createFallbackRevision>) {
  return ai.practiceSet ? formatPracticeSet(ai.practiceSet) : ai.practiceTask;
}

async function generateMentorRevision(context: RevisionContext, prompt: string) {
  try {
    return await generateGeminiRevision(prompt);
  } catch {
    return createFallbackRevision(context);
  }
}

export async function listRevisionContext(userId: string) {
  const [subtasks, sessions] = await Promise.all([
    prisma.subtask.findMany({
      where: { task: { roadmap: { goal: { userId, archived: false } } } },
      orderBy: { updatedAt: "desc" },
      take: 80,
      select: {
        id: true,
        title: true,
        status: true,
        progress: true,
        task: {
          select: {
            title: true,
            roadmap: { select: { title: true, goal: { select: { title: true } } } },
          },
        },
      },
    }),
    prisma.aIRevisionSession.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: 15,
      include: {
        subtask: { select: { title: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    }),
  ]);

  return {
    subtasks: subtasks.map((subtask) => ({
      id: subtask.id,
      title: subtask.title,
      status: subtask.status,
      progress: subtask.progress,
      taskTitle: subtask.task.title,
      roadmapTitle: subtask.task.roadmap.title,
      goalTitle: subtask.task.roadmap.goal.title,
    })),
    sessions,
  };
}

export async function startRevisionSession(
  userId: string,
  data: { subtaskId: string; mode: RevisionMode },
) {
  const context = await buildRevisionContext(userId, data.subtaskId);
  const session = await prisma.aIRevisionSession.create({
    data: {
      userId,
      subtaskId: data.subtaskId,
      mode: data.mode,
      model: aiModels.flash,
    },
  });
  const userMessage = "Start my revision from my notes and recent study history.";
  const ai = await generateMentorRevision(
    context,
    buildPrompt({ context, mode: data.mode, userMessage, chatHistory: [] }),
  );

  try {
    await prisma.aIRevisionSession.update({
      where: { id: session.id },
      data: {
        summary: ai.summaryDraft,
        conceptTags: ai.conceptTags,
        analogiesUsed: ai.analogiesUsed,
        messages: {
          create: [
            { role: "user", content: userMessage },
            {
              role: "assistant",
              content: ai.reply,
              recallQuestion: ai.recallQuestion,
              expectedAnswer: ai.expectedAnswer,
              practiceTask: practiceTaskForStorage(ai),
              challengeRecommendation: ai.challengeRecommendation,
            },
          ],
        },
      },
    });
  } catch (error) {
    logger.error("Failed to persist AI revision session update", error, { sessionId: session.id });
    // Best-effort: continue and return whatever session exists.
  }

  return getRevisionSession(userId, session.id);
}

export async function getRevisionSession(userId: string, sessionId: string) {
  return prisma.aIRevisionSession.findFirst({
    where: { id: sessionId, userId },
    include: {
      subtask: { select: { title: true } },
      messages: { orderBy: { createdAt: "asc" } },
    },
  });
}

export async function sendRevisionMessage(
  userId: string,
  sessionId: string,
  message: string,
) {
  const session = await prisma.aIRevisionSession.findFirst({
    where: { id: sessionId, userId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!session) {
    throw new Error("Revision session not found");
  }

  const context = await buildRevisionContext(userId, session.subtaskId);
  const ai = await generateMentorRevision(
    context,
    buildPrompt({
      context,
      mode: session.mode,
      userMessage: message,
      chatHistory: session.messages,
    }),
  );

  try {
    await prisma.aIRevisionSession.update({
      where: { id: sessionId },
      data: {
        summary: ai.summaryDraft,
        conceptTags: [...new Set([...session.conceptTags, ...ai.conceptTags])],
        analogiesUsed: [...new Set([...session.analogiesUsed, ...ai.analogiesUsed])],
        messages: {
          create: [
            { role: "user", content: message },
            {
              role: "assistant",
              content: ai.reply,
              recallQuestion: ai.recallQuestion,
              expectedAnswer: ai.expectedAnswer,
              practiceTask: practiceTaskForStorage(ai),
              challengeRecommendation: ai.challengeRecommendation,
            },
          ],
        },
      },
    });
  } catch (error) {
    logger.error("Failed to persist AI revision message", error, { sessionId });
    // fallthrough: return whatever is available
  }

  return getRevisionSession(userId, sessionId);
}

export async function saveRevisionSummary(
  userId: string,
  sessionId: string,
  summary: string,
) {
  const session = await prisma.aIRevisionSession.findFirst({
    where: { id: sessionId, userId },
    select: { id: true },
  });

  if (!session) {
    throw new Error("Revision session not found");
  }

  return prisma.aIRevisionSession.update({
    where: { id: sessionId },
    data: { summary },
  });
}
