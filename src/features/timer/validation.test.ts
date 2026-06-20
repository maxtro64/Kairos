import { describe, expect, it } from "vitest";

import {
  startFocusSessionSchema,
  updateFocusSessionSchema,
} from "@/features/timer/validation";

describe("timer validation", () => {
  it("requires every focus session to start from a subtask", () => {
    expect(startFocusSessionSchema.safeParse({ subtaskId: "" }).success).toBe(false);
    expect(startFocusSessionSchema.safeParse({ subtaskId: "subtask-1" }).success).toBe(
      true,
    );
  });

  it("rejects invalid quality ratings so analytics stay reliable", () => {
    expect(
      updateFocusSessionSchema.safeParse({
        action: "autosave",
        qualityRating: 6,
      }).success,
    ).toBe(false);
    expect(
      updateFocusSessionSchema.safeParse({
        action: "end",
        qualityRating: 5,
        confusionFlag: true,
      }).success,
    ).toBe(true);
  });
});
