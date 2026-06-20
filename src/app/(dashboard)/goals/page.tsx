import { HierarchyBoard } from "@/features/roadmap/hierarchy-board";
import { listGoalTrees } from "@/features/roadmap/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function GoalsPage() {
  const userId = await getOptionalCurrentUserId("Goals page");
  const goals = userId ? await listGoalTrees(userId) : [];

  return <HierarchyBoard initialGoals={serializeForClient(goals)} />;
}
