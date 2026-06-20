import { AnalyticsDashboard } from "@/features/analytics/analytics-dashboard";
import { getAnalyticsDashboard } from "@/features/analytics/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

const emptyAnalytics = {
  summary: {
    understandingScore: 0,
    confidenceScore: 0,
    retentionScore: 0,
    conceptHealth: { green: 0, yellow: 0, orange: 0, red: 0 },
    focusTimeHours: 0,
    focusConsistency: 0,
    challengeSuccess: 0,
    revisionCompletion: 0,
    masteryProgress: 0,
  },
  concepts: [],
  understandingGrowth: [],
  studyHours: [],
  qualityTrend: [],
  beltDistribution: [],
  weakConcepts: [],
  flaggedConcepts: [],
  revisionDueItems: [],
  weakConceptDetector: [],
  revisionNeeds: [],
  knowledgeRadar: {
    strong: [],
    weak: [],
    decaying: [],
    growing: [],
  },
};

export const dynamic = "force-dynamic";

export default async function AnalyticsPage() {
  let data: Awaited<ReturnType<typeof getAnalyticsDashboard>> | typeof emptyAnalytics =
    emptyAnalytics;

  try {
    const userId = await getOptionalCurrentUserId("Analytics page");
    data = userId ? await getAnalyticsDashboard(userId) : emptyAnalytics;
  } catch (error) {
    logger.error("Analytics page context failed; rendering empty analytics state", error);
  }

  return <AnalyticsDashboard data={serializeForClient(data)} />;
}
