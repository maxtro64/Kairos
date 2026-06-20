import { TaskWorkspace } from "@/features/tasks/task-workspace";
import { listTaskWorkspace } from "@/features/tasks/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function TasksPage() {
  const userId = await getOptionalCurrentUserId("Tasks page");
  const tasks = userId ? await listTaskWorkspace(userId) : [];

  return <TaskWorkspace initialTasks={serializeForClient(tasks)} />;
}
