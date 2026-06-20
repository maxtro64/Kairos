export type FocusSessionStatus = "running" | "paused" | "completed" | "abandoned";

export type FocusSessionView = {
  id: string;
  subtaskId: string;
  status: FocusSessionStatus;
  startedAt: Date;
  endedAt: Date | null;
  pausedAt: Date | null;
  accumulatedSeconds: number;
  durationSeconds: number;
  quickNote: string | null;
  qualityRating: number | null;
  confusionFlag: boolean;
  lastSavedAt: Date;
  subtask: {
    id: string;
    title: string;
    task: {
      id: string;
      title: string;
      roadmap: {
        id: string;
        title: string;
        goal: {
          id: string;
          title: string;
        };
      };
    };
  };
};

export type FocusSubtaskOption = {
  id: string;
  title: string;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
};
