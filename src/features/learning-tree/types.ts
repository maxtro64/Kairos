export type LearningTreeNodeType = "goal" | "roadmap" | "task" | "subtask";

export type LearningTreeNodeState =
  | "mastered"
  | "available"
  | "learning"
  | "weak"
  | "revision_due"
  | "challenge_ready"
  | "locked";

export type LearningTreeNextAction = "start_focus" | "revise" | "challenge" | "open_notes";

export type LearningTreeNode = {
  id: string;
  entityId: string;
  title: string;
  type: LearningTreeNodeType;
  progress: number;
  masteryStatus: LearningTreeNodeState;
  confidenceScore: number;
  retentionStatus: "fresh" | "due" | "overdue" | "unknown";
  nextAction: LearningTreeNextAction;
  blockerReason?: string | null;
  recommendationReason?: string | null;
  context: {
    goalId?: string;
    roadmapId?: string;
    taskId?: string;
    subtaskId?: string;
    conceptId?: string;
  };
  notesCount: number;
  challengesCount: number;
  hrefs: {
    focus: string;
    revision: string;
    challenge: string;
    notes: string;
  };
  children: LearningTreeNode[];
};

export type LearningTreeData = {
  roots: LearningTreeNode[];
  totalNodes: number;
  averageProgress: number;
};
