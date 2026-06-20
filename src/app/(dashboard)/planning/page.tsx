import { CalendarBoard, type CalendarData } from "@/features/calendar/calendar-board";
import { getCalendar } from "@/features/calendar/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

const emptyCalendar = {
  monthStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  rangeStart: new Date(),
  rangeEnd: new Date(),
  todayMission: null,
  events: [],
  legend: [
    { type: "focus_session", label: "Focus sessions", color: "focus" },
    { type: "revision_due", label: "Revision due", color: "revision" },
    { type: "challenge_ready", label: "Challenge ready", color: "challenge" },
    { type: "exam", label: "Exams/deadlines", color: "warning" },
    { type: "study_block", label: "Planned blocks", color: "ai" },
    { type: "mission_history", label: "Mission history", color: "muted" },
  ],
} satisfies CalendarData;

export const dynamic = "force-dynamic";

export default async function PlanningPage() {
  let data: Awaited<ReturnType<typeof getCalendar>> = emptyCalendar;

  try {
    const userId = await getOptionalCurrentUserId("Calendar page");
    data = userId ? await getCalendar(userId) : emptyCalendar;
  } catch (error) {
    logger.error("Calendar page context failed; rendering empty calendar state", error);
  }

  return <CalendarBoard data={serializeForClient(data) as CalendarData} />;
}
