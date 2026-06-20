import type { RevisionMode } from "@/generated/prisma/client";

export const revisionModes = [
  "quick_refresh",
  "guided_revision",
  "deep_dive",
] as const satisfies RevisionMode[];

export type RevisionModeId = (typeof revisionModes)[number];

export const revisionModeMeta: Record<
  RevisionModeId,
  { label: string; duration: string; description: string }
> = {
  quick_refresh: {
    label: "Quick Refresh",
    duration: "5 min",
    description: "Fast recall and one precise weak-spot check.",
  },
  guided_revision: {
    label: "Guided Revision",
    duration: "15-20 min",
    description: "Structured explanation, analogy, and recall loop.",
  },
  deep_dive: {
    label: "Deep Dive",
    duration: "Open",
    description: "Open-ended diagnosis and deeper concept repair.",
  },
};
