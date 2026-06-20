import type { LearningStatus, PrismaClient } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import type { GoalTree } from "@/features/roadmap/types";

const masteredStatus: LearningStatus = "mastered";

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function progressForStatus(status: LearningStatus) {
  if (status === "mastered") {
    return 100;
  }

  if (status === "challenged") {
    return 80;
  }

  if (status === "needs_revision") {
    return 55;
  }

  if (status === "learning") {
    return 35;
  }

  return 0;
}

type Tx = PrismaClient | Parameters<Parameters<typeof prisma.$transaction>[0]>[0];

async function assertGoalOwner(client: Tx, userId: string, goalId: string) {
  const goal = await client.goal.findFirst({
    where: { id: goalId, userId },
    select: { id: true },
  });

  if (!goal) {
    throw new Error("Goal not found");
  }
}

async function findRoadmapOwner(client: Tx, userId: string, roadmapId: string) {
  const roadmap = await client.roadmap.findFirst({
    where: { id: roadmapId, goal: { userId } },
    select: { id: true, goalId: true },
  });

  if (!roadmap) {
    throw new Error("Roadmap not found");
  }

  return roadmap;
}

async function findTaskOwner(client: Tx, userId: string, taskId: string) {
  const task = await client.task.findFirst({
    where: { id: taskId, roadmap: { goal: { userId } } },
    select: { id: true, roadmapId: true, roadmap: { select: { goalId: true } } },
  });

  if (!task) {
    throw new Error("Task not found");
  }

  return task;
}

async function findSubtaskOwner(client: Tx, userId: string, subtaskId: string) {
  const subtask = await client.subtask.findFirst({
    where: { id: subtaskId, task: { roadmap: { goal: { userId } } } },
    select: {
      id: true,
      taskId: true,
      task: { select: { roadmapId: true, roadmap: { select: { goalId: true } } } },
    },
  });

  if (!subtask) {
    throw new Error("Subtask not found");
  }

  return subtask;
}

async function recalculateTask(client: Tx, taskId: string) {
  const subtasks = await client.subtask.findMany({
    where: { taskId },
    select: { progress: true, status: true },
  });
  const progress = subtasks.length
    ? average(subtasks.map((subtask) => subtask.progress))
    : 0;
  const status: LearningStatus = subtasks.length
    ? subtasks.every((subtask) => subtask.status === masteredStatus)
      ? masteredStatus
      : subtasks.some((subtask) => subtask.status === "needs_revision" || subtask.status === "flagged")
        ? "needs_revision"
        : subtasks.some((subtask) => subtask.status === "challenged")
          ? "challenged"
          : subtasks.some((subtask) => subtask.status === "learning")
            ? "learning"
            : "not_started"
    : "not_started";

  await client.task.update({ where: { id: taskId }, data: { progress, status } });
}

async function recalculateRoadmap(client: Tx, roadmapId: string) {
  const tasks = await client.task.findMany({
    where: { roadmapId },
    select: { progress: true, status: true },
  });
  const progress = tasks.length ? average(tasks.map((task) => task.progress)) : 0;
  const status: LearningStatus = tasks.length
    ? tasks.every((task) => task.status === masteredStatus)
      ? masteredStatus
      : tasks.some((task) => task.status === "needs_revision" || task.status === "flagged")
        ? "needs_revision"
        : tasks.some((task) => task.status === "challenged")
          ? "challenged"
          : tasks.some((task) => task.status === "learning")
            ? "learning"
            : "not_started"
    : "not_started";

  await client.roadmap.update({ where: { id: roadmapId }, data: { progress, status } });
}

async function recalculateGoal(client: Tx, goalId: string) {
  const roadmaps = await client.roadmap.findMany({
    where: { goalId },
    select: { progress: true, status: true },
  });
  const progress = roadmaps.length
    ? average(roadmaps.map((roadmap) => roadmap.progress))
    : 0;
  const status = roadmaps.length
    ? roadmaps.every((roadmap) => roadmap.status === masteredStatus)
      ? masteredStatus
      : roadmaps.some((roadmap) => roadmap.status === "needs_revision" || roadmap.status === "flagged")
        ? "needs_revision"
        : roadmaps.some((roadmap) => roadmap.status === "challenged")
          ? "challenged"
          : roadmaps.some((roadmap) => roadmap.status === "learning")
            ? "learning"
            : "not_started"
    : "not_started";

  await client.goal.update({ where: { id: goalId }, data: { progress, status } });
}

export async function recalculateFromTask(client: Tx, taskId: string) {
  const task = await client.task.findUnique({
    where: { id: taskId },
    select: { roadmapId: true, roadmap: { select: { goalId: true } } },
  });

  if (!task) {
    return;
  }

  await recalculateTask(client, taskId);
  await recalculateRoadmap(client, task.roadmapId);
  await recalculateGoal(client, task.roadmap.goalId);
}

export async function listGoalTrees(userId: string): Promise<GoalTree[]> {
  return prisma.goal.findMany({
    where: { userId, archived: false },
    orderBy: { createdAt: "desc" },
    include: {
      roadmaps: {
        orderBy: { order: "asc" },
        include: {
          tasks: {
            orderBy: { order: "asc" },
            include: { subtasks: { orderBy: { order: "asc" } } },
          },
        },
      },
    },
  });
}

type GoalCreateData = {
  title: string;
  description?: string | null;
  subjects?: string[];
  currentLevel?: string | null;
  dailyStudyTarget?: number | null;
  deadline?: Date | null;
};

export async function createGoal(userId: string, data: GoalCreateData) {
  return prisma.goal.create({ data: { ...data, userId } });
}

export async function updateGoal(
  userId: string,
  goalId: string,
  data: Parameters<typeof prisma.goal.update>[0]["data"],
) {
  await assertGoalOwner(prisma, userId, goalId);
  return prisma.goal.update({ where: { id: goalId }, data });
}

export async function deleteGoal(userId: string, goalId: string) {
  await assertGoalOwner(prisma, userId, goalId);
  return prisma.goal.delete({ where: { id: goalId } });
}

export async function createRoadmap(
  userId: string,
  goalId: string,
  data: { title: string; description?: string | null },
) {
  return prisma.$transaction(async (tx) => {
    await assertGoalOwner(tx, userId, goalId);
    const count = await tx.roadmap.count({ where: { goalId } });
    const roadmap = await tx.roadmap.create({ data: { ...data, goalId, order: count } });
    await recalculateGoal(tx, goalId);
    return roadmap;
  });
}

export async function updateRoadmap(
  userId: string,
  roadmapId: string,
  data: {
    title?: string;
    description?: string | null;
    status?: LearningStatus;
    order?: number;
  },
) {
  return prisma.$transaction(async (tx) => {
    const roadmap = await findRoadmapOwner(tx, userId, roadmapId);
    const updateData = { ...data };
    if (data.status) {
      Object.assign(updateData, { progress: progressForStatus(data.status) });
    }
    const updated = await tx.roadmap.update({
      where: { id: roadmapId },
      data: updateData,
    });
    await recalculateGoal(tx, roadmap.goalId);
    return updated;
  });
}

export async function deleteRoadmap(userId: string, roadmapId: string) {
  return prisma.$transaction(async (tx) => {
    const roadmap = await findRoadmapOwner(tx, userId, roadmapId);
    const deleted = await tx.roadmap.delete({ where: { id: roadmapId } });
    await recalculateGoal(tx, roadmap.goalId);
    return deleted;
  });
}

export async function createTask(
  userId: string,
  roadmapId: string,
  data: { title: string; description?: string | null },
) {
  return prisma.$transaction(async (tx) => {
    const roadmap = await findRoadmapOwner(tx, userId, roadmapId);
    const count = await tx.task.count({ where: { roadmapId } });
    const task = await tx.task.create({ data: { ...data, roadmapId, order: count } });
    await recalculateRoadmap(tx, roadmapId);
    await recalculateGoal(tx, roadmap.goalId);
    return task;
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  data: {
    title?: string;
    description?: string | null;
    status?: LearningStatus;
    order?: number;
  },
) {
  return prisma.$transaction(async (tx) => {
    const task = await findTaskOwner(tx, userId, taskId);
    const updateData = { ...data };
    if (data.status) {
      Object.assign(updateData, { progress: progressForStatus(data.status) });
    }
    const updated = await tx.task.update({ where: { id: taskId }, data: updateData });
    await recalculateRoadmap(tx, task.roadmapId);
    await recalculateGoal(tx, task.roadmap.goalId);
    return updated;
  });
}

export async function deleteTask(userId: string, taskId: string) {
  return prisma.$transaction(async (tx) => {
    const task = await findTaskOwner(tx, userId, taskId);
    const deleted = await tx.task.delete({ where: { id: taskId } });
    await recalculateRoadmap(tx, task.roadmapId);
    await recalculateGoal(tx, task.roadmap.goalId);
    return deleted;
  });
}

export async function createSubtask(
  userId: string,
  taskId: string,
  data: { title: string; description?: string | null },
) {
  return prisma.$transaction(async (tx) => {
    await findTaskOwner(tx, userId, taskId);
    const count = await tx.subtask.count({ where: { taskId } });
    const subtask = await tx.subtask.create({ data: { ...data, taskId, order: count } });
    await recalculateFromTask(tx, taskId);
    return subtask;
  });
}

export async function updateSubtask(
  userId: string,
  subtaskId: string,
  data: {
    title?: string;
    description?: string | null;
    status?: LearningStatus;
    order?: number;
  },
) {
  return prisma.$transaction(async (tx) => {
    const subtask = await findSubtaskOwner(tx, userId, subtaskId);
    const updateData = { ...data };
    if (data.status) {
      Object.assign(updateData, { progress: progressForStatus(data.status) });
    }
    const updated = await tx.subtask.update({
      where: { id: subtaskId },
      data: updateData,
    });
    await recalculateFromTask(tx, subtask.taskId);
    return updated;
  });
}

export async function deleteSubtask(userId: string, subtaskId: string) {
  return prisma.$transaction(async (tx) => {
    const subtask = await findSubtaskOwner(tx, userId, subtaskId);
    const deleted = await tx.subtask.delete({ where: { id: subtaskId } });
    await recalculateFromTask(tx, subtask.taskId);
    return deleted;
  });
}
