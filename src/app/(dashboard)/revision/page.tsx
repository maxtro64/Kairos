import { RevisionView } from "@/features/revision/revision-view";
import { listRevisionContext } from "@/features/ai/revision-service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function RevisionPage() {
  let context: Awaited<ReturnType<typeof listRevisionContext>> = {
    subtasks: [],
    sessions: [],
  };

  try {
    const userId = await getOptionalCurrentUserId("Revision page");
    context = userId ? await listRevisionContext(userId) : context;
  } catch (error) {
    logger.error("Revision page context failed; rendering empty revision state", error);
  }

  return <RevisionView sessions={serializeForClient(context.sessions)} subtasks={context.subtasks} />;
}
