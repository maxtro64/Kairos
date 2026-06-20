import { ReportsWorkspace } from "@/features/reports/reports-workspace";
import { getReportsContext } from "@/features/reports/service";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { serializeForClient } from "@/lib/serialize";

export default async function ReportsPage() {
  const userId = await getOptionalCurrentUserId("Reports page");
  const data = userId
    ? await getReportsContext(userId)
    : { subtasks: [], goals: [], currentMonth: new Date().toISOString().slice(0, 7) };

  return <ReportsWorkspace data={serializeForClient(data)} />;
}
