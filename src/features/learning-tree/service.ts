import type { LearningStatus, MasteryRecord } from "@/generated/prisma/client";

import type {
  LearningTreeData,
  LearningTreeNextAction,
  LearningTreeNode,
  LearningTreeNodeState,
  LearningTreeNodeType,
} from "@/features/learning-tree/types";
import { prisma } from "@/lib/prisma";

function average(values: number[]) {
  if (!values.length) return 0;
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function retentionStatus(records: Array<Pick<MasteryRecord, "nextVerificationAt" | "retentionScore">>) {
  const now = Date.now();
  if (!records.length) return "unknown" as const;
  if (records.some((record) => record.nextVerificationAt && record.nextVerificationAt.getTime() < now - 86_400_000)) {
    return "overdue" as const;
  }
  if (records.some((record) => record.nextVerificationAt && record.nextVerificationAt.getTime() <= now)) {
    return "due" as const;
  }
  if (average(records.map((record) => record.retentionScore)) < 45) return "due" as const;
  return "fresh" as const;
}

function stateFromSignals(input: {
  status: LearningStatus;
  progress: number;
  confidenceScore: number;
  retentionStatus: "fresh" | "due" | "overdue" | "unknown";
  challengesReady: number;
  dependencyLocked?: boolean;
}): LearningTreeNodeState {
  if (input.dependencyLocked) return "locked";
  if (input.status === "mastered" || input.progress >= 100) return "mastered";
  if (input.retentionStatus === "due" || input.retentionStatus === "overdue") return "revision_due";
  if (input.status === "needs_revision" || input.status === "flagged" || input.confidenceScore < 55) return "weak";
  if (input.challengesReady > 0 || input.status === "challenged") return "challenge_ready";
  return input.progress > 0 || input.status === "learning" ? "learning" : "available";
}

function nextActionFromState(state: LearningTreeNodeState): LearningTreeNextAction {
  if (state === "revision_due" || state === "weak") return "revise";
  if (state === "challenge_ready") return "challenge";
  if (state === "locked") return "start_focus";
  return "start_focus";
}

function contextQuery(context: LearningTreeNode["context"]) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(context)) {
    if (value) params.set(key, value);
  }
  params.set("source", "learning-tree");
  return params.toString();
}

function hrefs(
  context: LearningTreeNode["context"],
  fallbackType: LearningTreeNodeType,
  fallbackEntityId: string,
) {
  const query = contextQuery(
    Object.keys(context).length ? context : { [`${fallbackType}Id`]: fallbackEntityId },
  );
  return {
    focus: `/focus?${query}`,
    revision: `/revision?${query}`,
    challenge: `/challenges?${query}`,
    notes: `/notes?${query}`,
  };
}

function preferredActionHrefs(
  type: LearningTreeNodeType,
  entityId: string,
  children: LearningTreeNode[],
  context: LearningTreeNode["context"],
) {
  if (type === "subtask") return hrefs(context, type, entityId);

  const stack = [...children];
  let fallback: LearningTreeNode | null = null;

  while (stack.length) {
    const node = stack.shift()!;
    if (!fallback && node.type === "subtask") fallback = node;
    if (
      node.type === "subtask" &&
      node.masteryStatus !== "mastered" &&
      node.masteryStatus !== "locked"
    ) {
      return node.hrefs;
    }
    stack.push(...node.children);
  }

  return fallback?.hrefs ?? hrefs(context, type, entityId);
}

function countNodes(nodes: LearningTreeNode[]): number {
  return nodes.reduce((sum, node) => sum + 1 + countNodes(node.children), 0);
}

export async function getLearningTree(userId: string): Promise<LearningTreeData> {
  const goals = await prisma.goal.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: "desc" },
    include: {
      roadmaps: {
        orderBy: { order: "asc" },
        include: {
          conceptLinks: true,
          tasks: {
            orderBy: { order: "asc" },
            include: {
              studyBlocks: true,
              subtasks: {
                orderBy: { order: "asc" },
                include: {
                  notes: { select: { id: true } },
                  challenges: { select: { id: true, status: true } },
                  masteryRecords: { where: { userId } },
                },
              },
            },
          },
        },
      },
    },
  });

  const roots = goals.map((goal) => {
    const roadmapNodes = goal.roadmaps.map((roadmap, roadmapIndex) => {
      const roadmapLocked = roadmapIndex > 0 && (goal.roadmaps[roadmapIndex - 1]?.progress ?? 0) < 100;
      const taskNodes = roadmap.tasks.map((task, taskIndex) => {
        const taskLocked = roadmapLocked || (taskIndex > 0 && (roadmap.tasks[taskIndex - 1]?.progress ?? 0) < 100);
        const subtaskNodes = task.subtasks.map((subtask, subtaskIndex) => {
          const subtaskLocked = taskLocked || (subtaskIndex > 0 && (task.subtasks[subtaskIndex - 1]?.progress ?? 0) < 100);
          const mastery = subtask.masteryRecords[0];
          const retention = retentionStatus(subtask.masteryRecords);
          const confidenceScore = mastery?.confidenceScore ?? subtask.progress;
          const challengesReady = subtask.challenges.filter((challenge) => challenge.status === "generated").length;
          const masteryStatus = stateFromSignals({
            status: subtask.status,
            progress: subtask.progress,
            confidenceScore,
            retentionStatus: retention,
            challengesReady,
            dependencyLocked: subtaskLocked,
          });
          const context = {
            goalId: goal.id,
            roadmapId: roadmap.id,
            taskId: task.id,
            subtaskId: subtask.id,
          };

          return {
            id: `subtask:${subtask.id}`,
            entityId: subtask.id,
            title: subtask.title,
            type: "subtask",
            progress: subtask.progress,
            masteryStatus,
            confidenceScore,
            retentionStatus: retention,
            nextAction: nextActionFromState(masteryStatus),
            blockerReason: subtaskLocked ? "Complete the previous subtask before opening this node." : null,
            recommendationReason:
              masteryStatus === "revision_due"
                ? "Retention is due."
                : masteryStatus === "weak"
                  ? "Confidence or understanding is below target."
                  : masteryStatus === "challenge_ready"
                    ? "A challenge is ready to prove this node."
                    : masteryStatus === "available"
                      ? "This is the next available learning node."
                      : null,
            context,
            notesCount: subtask.notes.length,
            challengesCount: subtask.challenges.length,
            hrefs: preferredActionHrefs("subtask", subtask.id, [], context),
            children: [],
          } satisfies LearningTreeNode;
        });

        const childRecords = task.subtasks.flatMap((subtask) => subtask.masteryRecords);
        const confidenceScore = average(subtaskNodes.map((node) => node.confidenceScore));
        const retention = retentionStatus(childRecords);
        const challengesReady = subtaskNodes.filter((node) => node.masteryStatus === "challenge_ready").length;
        const masteryStatus = stateFromSignals({
          status: task.status,
          progress: task.progress,
          confidenceScore,
          retentionStatus: retention,
          challengesReady,
          dependencyLocked: taskLocked,
        });
        const context = { goalId: goal.id, roadmapId: roadmap.id, taskId: task.id };

        return {
          id: `task:${task.id}`,
          entityId: task.id,
          title: task.title,
          type: "task",
          progress: task.progress,
          masteryStatus,
          confidenceScore,
          retentionStatus: retention,
          nextAction: nextActionFromState(masteryStatus),
          blockerReason: taskLocked ? "Complete the previous task before this task unlocks." : null,
          recommendationReason:
            masteryStatus === "revision_due"
              ? "At least one child node has retention due."
              : masteryStatus === "weak"
                ? "One or more subtasks need repair."
                : masteryStatus === "challenge_ready"
                  ? "A child challenge is ready."
                  : masteryStatus === "available"
                    ? "This task is available."
                    : null,
          context,
          notesCount: subtaskNodes.reduce((sum, node) => sum + node.notesCount, 0),
          challengesCount: subtaskNodes.reduce((sum, node) => sum + node.challengesCount, 0),
          hrefs: preferredActionHrefs("task", task.id, subtaskNodes, context),
          children: subtaskNodes,
        } satisfies LearningTreeNode;
      });

      const confidenceScore = average(taskNodes.map((node) => node.confidenceScore));
      const retention = taskNodes.some((node) => node.retentionStatus === "overdue")
        ? "overdue"
        : taskNodes.some((node) => node.retentionStatus === "due")
          ? "due"
          : taskNodes.length
            ? "fresh"
            : "unknown";
      const challengesReady = taskNodes.filter((node) => node.masteryStatus === "challenge_ready").length;
      const masteryStatus = stateFromSignals({
        status: roadmap.status,
        progress: roadmap.progress,
        confidenceScore,
        retentionStatus: retention,
        challengesReady,
        dependencyLocked: roadmapLocked,
      });
      const context = { goalId: goal.id, roadmapId: roadmap.id };

      return {
        id: `roadmap:${roadmap.id}`,
        entityId: roadmap.id,
        title: roadmap.title,
        type: "roadmap",
        progress: roadmap.progress,
        masteryStatus,
        confidenceScore,
        retentionStatus: retention,
        nextAction: nextActionFromState(masteryStatus),
        blockerReason: roadmapLocked ? "Complete the previous roadmap stage before this stage unlocks." : null,
        recommendationReason:
          masteryStatus === "revision_due"
            ? "A stage concept needs retention proof."
            : masteryStatus === "weak"
              ? "This stage contains weak learning signals."
              : masteryStatus === "challenge_ready"
                ? "A challenge in this stage is ready."
                : masteryStatus === "available"
                  ? "This stage is available."
                  : null,
        context,
        notesCount: taskNodes.reduce((sum, node) => sum + node.notesCount, 0),
        challengesCount: taskNodes.reduce((sum, node) => sum + node.challengesCount, 0),
        hrefs: preferredActionHrefs("roadmap", roadmap.id, taskNodes, context),
        children: taskNodes,
      } satisfies LearningTreeNode;
    });

    const confidenceScore = average(roadmapNodes.map((node) => node.confidenceScore));
    const retention = roadmapNodes.some((node) => node.retentionStatus === "overdue")
      ? "overdue"
      : roadmapNodes.some((node) => node.retentionStatus === "due")
        ? "due"
        : roadmapNodes.length
          ? "fresh"
          : "unknown";
    const challengesReady = roadmapNodes.filter((node) => node.masteryStatus === "challenge_ready").length;
    const masteryStatus = stateFromSignals({
      status: goal.status,
      progress: goal.progress,
      confidenceScore,
      retentionStatus: retention,
      challengesReady,
    });
    const context = { goalId: goal.id };

    return {
      id: `goal:${goal.id}`,
      entityId: goal.id,
      title: goal.title,
      type: "goal",
      progress: goal.progress,
      masteryStatus,
      confidenceScore,
      retentionStatus: retention,
      nextAction: nextActionFromState(masteryStatus),
      blockerReason: null,
      recommendationReason:
        masteryStatus === "revision_due"
          ? "At least one roadmap needs retention proof."
          : masteryStatus === "weak"
            ? "This goal contains weak learning signals."
            : masteryStatus === "challenge_ready"
              ? "A challenge in this goal is ready."
              : "Open the next available child node.",
      context,
      notesCount: roadmapNodes.reduce((sum, node) => sum + node.notesCount, 0),
      challengesCount: roadmapNodes.reduce((sum, node) => sum + node.challengesCount, 0),
      hrefs: preferredActionHrefs("goal", goal.id, roadmapNodes, context),
      children: roadmapNodes,
    } satisfies LearningTreeNode;
  });

  return {
    roots,
    totalNodes: countNodes(roots),
    averageProgress: average(roots.map((root) => root.progress)),
  };
}

export async function getLearningTreeNode(userId: string, nodeId: string) {
  const tree = await getLearningTree(userId);
  const stack = [...tree.roots];

  while (stack.length) {
    const node = stack.shift()!;
    if (node.id === nodeId || node.entityId === nodeId) return node;
    stack.push(...node.children);
  }

  throw new Error("Learning tree node not found");
}

export async function runLearningTreeAction(
  userId: string,
  nodeId: string,
  action: LearningTreeNextAction,
) {
  const node = await getLearningTreeNode(userId, nodeId);
  if (node.masteryStatus === "locked") {
    throw new Error(node.blockerReason ?? "This learning node is locked by prerequisites.");
  }

  return {
    node,
    action,
    href:
      action === "revise"
        ? node.hrefs.revision
        : action === "challenge"
          ? node.hrefs.challenge
          : action === "open_notes"
            ? node.hrefs.notes
            : node.hrefs.focus,
  };
}
