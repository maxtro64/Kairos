import { describe, expect, it } from "vitest";

import { parseStoredFocusSession } from "@/features/timer/recovery";

describe("timer recovery", () => {
  it("recovers a valid locally persisted session", () => {
    const session = parseStoredFocusSession<{ id: string; durationSeconds: number }>(
      JSON.stringify({ id: "session-1", durationSeconds: 120, localElapsed: 150 }),
    );

    expect(session).toEqual({
      id: "session-1",
      durationSeconds: 120,
      localElapsed: 150,
    });
  });

  it("returns null for corrupted local state instead of crashing the timer", () => {
    expect(parseStoredFocusSession("{bad json")).toBeNull();
  });
});
