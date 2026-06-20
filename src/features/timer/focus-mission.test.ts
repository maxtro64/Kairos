import { describe, expect, it, vi } from "vitest";

import { completeStudyMissionStep } from "@/features/timer/focus-mission";

describe("focus mission integration", () => {
  it("completes the study mission step for the ended focus subtask", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        mission: {
          completionFeedback: {
            title: "Study Progress Saved",
            body: "Progress updated.",
            tone: "success",
          },
        },
      }),
    );

    const result = await completeStudyMissionStep(fetcher, "subtask-123");

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher).toHaveBeenCalledWith("/api/mission/complete-step", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stepId: "study:subtask-123" }),
    });
    expect(result.mission?.completionFeedback?.title).toBe("Study Progress Saved");
  });

  it("surfaces mission completion failure without hiding the focus completion", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ error: "Mission unavailable" }, { status: 503 }),
    );

    await expect(completeStudyMissionStep(fetcher, "subtask-123")).rejects.toThrow(
      "Mission unavailable",
    );
  });
});
