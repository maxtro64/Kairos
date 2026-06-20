import { FocusTimer } from "@/features/timer/focus-timer";
import { listFocusContext } from "@/features/timer/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";
import { fmtDate } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function FocusPage() {
  let context: Awaited<ReturnType<typeof listFocusContext>> = {
    subtasks: [],
    activeSession: null,
    previousSessions: [],
  };

  try {
    const userId = await getOptionalCurrentUserId("Focus page");
    context = userId ? await listFocusContext(userId) : context;
  } catch (error) {
    logger.error("Focus page context failed; rendering empty focus chamber", error);
  }

  const subtasks = serializeForClient(context.subtasks);


  return (
    <FocusTimer
      activeSession={
        context.activeSession
          ? {
              ...context.activeSession,
              startedAt: fmtDate(context.activeSession.startedAt),
              endedAt: context.activeSession.endedAt ? fmtDate(context.activeSession.endedAt) : null,
              pausedAt: context.activeSession.pausedAt ? fmtDate(context.activeSession.pausedAt) : null,
              lastSavedAt: fmtDate(context.activeSession.lastSavedAt),
              notes: context.activeSession.notes.map((note) => ({
                ...note,
                updatedAt: fmtDate(note.updatedAt),
              })),
            }
          : null
      }
      previousSessions={context.previousSessions.map((item) => ({
        ...item,
        startedAt: fmtDate(item.startedAt),
        endedAt: item.endedAt ? fmtDate(item.endedAt) : null,
        pausedAt: item.pausedAt ? fmtDate(item.pausedAt) : null,
        lastSavedAt: fmtDate(item.lastSavedAt),
      }))}
      subtasks={subtasks}
    />
  );
}
