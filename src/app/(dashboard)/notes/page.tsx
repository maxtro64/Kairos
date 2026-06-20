import { NotesWorkspaceLoader } from "@/features/notes/notes-workspace-loader";
import { listNotesContext } from "@/features/notes/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function NotesPage() {
  const userId = await getOptionalCurrentUserId("Notes page");
  const context = userId
    ? await listNotesContext(userId)
    : { subtasks: [], notes: [], activeSession: null };

  return (
    <NotesWorkspaceLoader
      activeSession={serializeForClient(context.activeSession)}
      notes={serializeForClient(context.notes)}
      subtasks={context.subtasks}
    />
  );
}
