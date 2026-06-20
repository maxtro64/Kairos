import type { LearningStatus } from "@/generated/prisma/client";

export const learningStatuses = [
  "not_started",
  "learning",
  "needs_revision",
  "challenged",
  "mastered",
  "flagged",
] as const satisfies LearningStatus[];

export type HierarchyStatus = (typeof learningStatuses)[number];

export type GoalTree = {
  id: string;
  title: string;
  description: string | null;
  subjects: string[];
  currentLevel: string | null;
  dailyStudyTarget: number | null;
  deadline: Date | null;
  status: HierarchyStatus;
  progress: number;
  roadmaps: RoadmapTree[];
};

export type RoadmapTree = {
  id: string;
  title: string;
  description: string | null;
  status: HierarchyStatus;
  progress: number;
  order: number;
  tasks: TaskTree[];
};

export type TaskTree = {
  id: string;
  title: string;
  description: string | null;
  status: HierarchyStatus;
  progress: number;
  order: number;
  subtasks: SubtaskTree[];
};

export type SubtaskTree = {
  id: string;
  title: string;
  description: string | null;
  status: HierarchyStatus;
  progress: number;
  order: number;
};
