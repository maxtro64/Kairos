import { FlashcardsWorkspace } from "@/features/flashcards/flashcards-workspace";
import { listFlashcardContext } from "@/features/flashcards/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function FlashcardsPage() {
  const userId = await getOptionalCurrentUserId("Flashcards page");
  const context = userId
    ? await listFlashcardContext(userId)
    : { notes: [], dueCards: [], recentCards: [] };

  return (
    <FlashcardsWorkspace
      dueCards={serializeForClient(context.dueCards)}
      notes={context.notes}
      recentCards={serializeForClient(context.recentCards)}
    />
  );
}
