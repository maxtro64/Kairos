export type MissionCompleteFetch = (
  input: RequestInfo | URL,
  init?: RequestInit,
) => Promise<Response>;

export async function completeStudyMissionStep(
  fetcher: MissionCompleteFetch,
  subtaskId: string,
) {
  const response = await fetcher("/api/mission/complete-step", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stepId: `study:${subtaskId}` }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Mission progress could not be updated.");
  }

  return response.json() as Promise<{
    mission?: {
      progress?: number;
      completionFeedback?: { title: string; body: string; tone: string } | null;
    };
  }>;
}
