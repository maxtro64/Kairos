import { ChallengeArena } from "@/features/challenges/challenge-arena";
import { listChallengeArena } from "@/features/challenges/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { serializeForClient } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function ChallengesPage() {
  let context: Awaited<ReturnType<typeof listChallengeArena>> = {
    subtasks: [],
    challenges: [],
  };

  try {
    const userId = await getOptionalCurrentUserId("Challenges page");
    context = userId ? await listChallengeArena(userId) : context;
  } catch (error) {
    logger.error("Challenges page context failed; rendering empty challenge arena", error);
  }

  return (
    <ChallengeArena
      challenges={serializeForClient(context.challenges)}
      subtasks={context.subtasks}
    />
  );
}
