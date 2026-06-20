import { JournalWorkspace } from "@/features/journal/journal-workspace";
import { getJournalDashboard } from "@/features/journal/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function JournalPage() {
  const userId = await getOptionalCurrentUserId("Journal page");
  const data = userId
    ? await getJournalDashboard(userId)
    : {
        today: new Date(),
        weekStart: new Date(),
        weekEnd: new Date(),
        dailyEntries: [],
        todayEntry: null,
        weeklyEntry: null,
        studiedTasks: [],
        linkedToday: [],
        weeklyWins: [],
        reflectionSignals: {
          avoidedSubjects: [],
          bestFocusHours: [],
          lowQualitySessions: [],
          strongestImprovementArea: "Not enough understanding ratings yet",
          repeatedlyFlaggedConcept: "No repeated flagged concept yet",
        },
      };

  return <JournalWorkspace data={serializeForClient(data)} />;
}
