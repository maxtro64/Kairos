import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { AiRouterService, type ModelOverride } from "@/features/ai/ai-router.service";
import type { AiHelpRequest, AiHelpResponse } from "@/features/ai/ai-help-dto";
import { buildKairosSystemPrompt } from "@/features/ai/prompts/system-prompts";
import type { TaskType } from "@/features/ai/prompts/subject-routing";
import { detectSubject } from "@/features/ai/utils/detect-subject";
import { sanitizeAiInput, buildUntrustedContext } from "@/features/ai/utils/sanitize-ai-input";

type HelpContext = Awaited<ReturnType<AiHelpService["buildHelpContext"]>>;

function taskTypeForAction(action: AiHelpRequest["action"]): TaskType {
  if (action === "generate_challenge") return "challenge_generation";
  if (action === "suggest_revision") return "friendly_revision";
  if (action === "generate_example") return "friendly_revision";
  if (action === "solve_doubt") return "friendly_revision";
  if (action === "explain_concept") return "friendly_revision";
  return "general_chat";
}

function fallbackHelp(input: AiHelpRequest, context: HelpContext): AiHelpResponse {
  const node = context.selectedNode;
  const weakArea = context.weakAreas[0];
  const target = weakArea ?? node?.title ?? "this topic";
  const actionLine =
    input.action === "generate_challenge"
      ? `Try this challenge: explain ${target}, then give one example and one common mistake.`
      : input.action === "generate_example"
        ? `Example: take ${target} and walk through one tiny concrete case before generalizing.`
        : input.action === "suggest_revision"
          ? `Revise ${target} first because it has the strongest weak-area signal.`
          : `Let's repair ${target} from your current context.`;

  return {
    answer: `${actionLine}\n\nFrom your Kairos context: ${context.contextSummary.openDoubts} open doubt(s), ${context.contextSummary.notes} note(s), and mastery is ${context.contextSummary.masteryStatus}. Recall check: can you explain the idea in your own words without looking?`,
    modelUsed: "kairos-template-fallback",
    provider: "fallback",
    fallbackUsed: true,
    selectedNode: node,
    action: input.action,
    contextSummary: context.contextSummary,
  };
}

export class AiHelpService {
  private router = new AiRouterService();

  async help(userId: string, input: AiHelpRequest): Promise<AiHelpResponse> {
    const context = await this.buildHelpContext(userId, input);
    const cleanMessage = sanitizeAiInput(input.message, 4000);
    const subject = detectSubject(
      `${cleanMessage}\n${context.selectedNode?.title ?? ""}\n${context.notes
        .map((note) => note.contentText)
        .join("\n")}`,
    );
    const taskType = taskTypeForAction(input.action);
    const plan = this.router.createPlan({
      subject,
      taskType,
      modelOverride: input.modelOverride as ModelOverride,
    });

    const systemPrompt = `${buildKairosSystemPrompt({
      userLevel: input.userLevel,
      mode: input.mode,
    })}

You are Kairos AI Help, a contextual learning mentor.
Do not act like a generic chatbot.
Use the selected node, notes, doubts, weak areas, challenge history, and mastery status.
Keep the answer concise and action-oriented.
Always include one recall question or next action.
If the context is thin, say what evidence is missing and ask the student to add a note or challenge attempt.`;

    const contextText = buildUntrustedContext([
      `Selected node: ${JSON.stringify(context.selectedNode)}`,
      `Mastery: ${JSON.stringify(context.mastery)}`,
      `Weak areas: ${JSON.stringify(context.weakAreas)}`,
      `Open doubts: ${JSON.stringify(context.doubts)}`,
      `Recent notes: ${JSON.stringify(context.notes)}`,
      `Challenge history: ${JSON.stringify(context.challenges)}`,
      input.action === "generate_challenge"
        ? "Generate a challenge-style prompt, not a full challenge record."
        : undefined,
    ]);

    const providers = [plan.primary, ...plan.fallbacks];
    for (const [index, provider] of providers.entries()) {
      try {
        const result = await provider.generateResponse({
          systemPrompt,
          userPrompt: `[${input.action}] ${cleanMessage}`,
          context: contextText,
          temperature: input.action === "generate_challenge" ? 0.35 : 0.45,
          maxTokens: input.mode === "deep" ? Math.max(plan.maxTokens, 1000) : plan.maxTokens,
        });

        await this.logUsage({
          userId,
          provider: result.provider,
          model: result.modelUsed,
          subjectDetected: subject,
          taskType,
          tokensUsed: result.tokensUsed,
          fallbackUsed: index > 0,
        });

        return {
          answer: result.text,
          modelUsed: result.modelUsed,
          provider: result.provider,
          fallbackUsed: index > 0,
          selectedNode: context.selectedNode,
          action: input.action,
          contextSummary: context.contextSummary,
        };
      } catch (error) {
        logger.warn("AI help provider failed; trying fallback", {
          provider: provider.name,
          action: input.action,
          taskType,
          errorMessage: error instanceof Error ? error.message : String(error),
        });
      }
    }

    return fallbackHelp(input, context);
  }

  private async buildHelpContext(userId: string, input: AiHelpRequest) {
    const selectedSubtaskId =
      input.subtaskId ??
      (input.doubtId
        ? (
            await prisma.doubt.findFirst({
              where: { id: input.doubtId, userId },
              select: { subtaskId: true },
            })
          )?.subtaskId
        : undefined);

    const selectedNode = selectedSubtaskId
      ? await prisma.subtask.findFirst({
          where: { id: selectedSubtaskId, task: { roadmap: { goal: { userId } } } },
          select: {
            id: true,
            title: true,
            task: {
              select: {
                title: true,
                roadmap: { select: { title: true, goal: { select: { title: true } } } },
              },
            },
          },
        })
      : await prisma.subtask.findFirst({
          where: { task: { roadmap: { goal: { userId, archived: false } } } },
          orderBy: { updatedAt: "desc" },
          select: {
            id: true,
            title: true,
            task: {
              select: {
                title: true,
                roadmap: { select: { title: true, goal: { select: { title: true } } } },
              },
            },
          },
        });

    const subtaskId = selectedNode?.id;
    const [notes, doubts, challenges, mastery] = await Promise.all([
      subtaskId
        ? prisma.note.findMany({
            where: { userId, subtaskId },
            orderBy: { updatedAt: "desc" },
            take: 5,
            select: { id: true, title: true, contentText: true, updatedAt: true },
          })
        : [],
      prisma.doubt.findMany({
        where: {
          userId,
          ...(subtaskId ? { subtaskId } : {}),
          ...(input.doubtId ? { id: input.doubtId } : {}),
        },
        orderBy: { updatedAt: "desc" },
        take: 8,
        select: {
          id: true,
          title: true,
          description: true,
          status: true,
          conceptTags: true,
          updatedAt: true,
        },
      }),
      subtaskId
        ? prisma.challenge.findMany({
            where: { userId, subtaskId },
            orderBy: { updatedAt: "desc" },
            take: 6,
            select: {
              id: true,
              title: true,
              type: true,
              status: true,
              score: true,
              confidenceScore: true,
              weakConcepts: true,
              failedAreas: true,
              feedback: true,
              updatedAt: true,
            },
          })
        : [],
      subtaskId
        ? prisma.masteryRecord.findUnique({
            where: { userId_subtaskId: { userId, subtaskId } },
            select: {
              belt: true,
              confidenceScore: true,
              retentionScore: true,
              understandingScore: true,
              evidenceCount: true,
            },
          })
        : null,
    ]);

    const weakAreas = [
      ...doubts.flatMap((doubt) => doubt.conceptTags),
      ...challenges.flatMap((challenge) => [
        ...challenge.weakConcepts,
        ...challenge.failedAreas,
      ]),
    ].filter(Boolean);

    const selected = selectedNode
      ? {
          id: selectedNode.id,
          title: selectedNode.title,
          taskTitle: selectedNode.task.title,
          roadmapTitle: selectedNode.task.roadmap.title,
          goalTitle: selectedNode.task.roadmap.goal.title,
        }
      : null;

    return {
      selectedNode: selected,
      notes: notes.map((note) => ({
        ...note,
        contentText: sanitizeAiInput(note.contentText.slice(0, 1800), 1800),
      })),
      doubts,
      challenges,
      mastery,
      weakAreas: [...new Set(weakAreas)].slice(0, 12),
      contextSummary: {
        notes: notes.length,
        openDoubts: doubts.filter((doubt) => doubt.status === "open").length,
        challenges: challenges.length,
        masteryStatus: mastery
          ? `${mastery.belt} belt, ${mastery.understandingScore}% understanding`
          : "No mastery record yet",
        weakAreas: [...new Set(weakAreas)].slice(0, 5),
      },
    };
  }

  private async logUsage(input: {
    userId: string;
    provider: string;
    model: string;
    subjectDetected: string;
    taskType: string;
    tokensUsed?: number;
    fallbackUsed: boolean;
  }) {
    try {
      await prisma.aiUsageLog.create({
        data: {
          userId: input.userId,
          provider: input.provider,
          model: input.model,
          subjectDetected: input.subjectDetected,
          taskType: input.taskType,
          tokensUsed: input.tokensUsed,
          fallbackUsed: input.fallbackUsed,
        },
      });
    } catch (error) {
      logger.warn("AI help usage logging failed", {
        errorMessage: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
