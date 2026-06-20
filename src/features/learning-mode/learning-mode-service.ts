import { LearningMode } from "./learning-mode-store";

export class LearningModeService {
  static getModeBehavior(mode: LearningMode) {
    switch (mode) {
      case "AI_MENTOR":
        return {
          aiGenerated: true,
          userControlled: false,
          recommendationFrequency: "high",
          description: "AI generates roadmaps, missions, revisions, and challenges automatically.",
        };
      case "SELF_DIRECTED":
        return {
          aiGenerated: false,
          userControlled: true,
          recommendationFrequency: "none",
          description: "User manually creates and designs all study roadmaps and tasks.",
        };
      case "HYBRID":
      default:
        return {
          aiGenerated: true,
          userControlled: true,
          recommendationFrequency: "medium",
          description: "User maintains full control while AI provides continuous optimization and recommendations.",
        };
    }
  }
}
