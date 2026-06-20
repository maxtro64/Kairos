"use client";

export type MissionCompletionFeedback = {
  title?: string;
  message?: string;
  progressGained?: number;
  nextRecommendation?: string;
};

export type MissionCompletionResult = {
  mission?: {
    progress?: number;
    completionFeedback?: MissionCompletionFeedback;
  } | null;
};

export async function completeMissionStep(
  stepId: string,
  fetcher: typeof fetch = fetch,
): Promise<MissionCompletionResult> {
  if (!stepId) throw new Error("Mission step id is required");

  const response = await fetcher("/api/mission/complete-step", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stepId }),
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Mission step completion failed");
  }

  return response.json() as Promise<MissionCompletionResult>;
}
