import { describe, expect, it } from "vitest";

import { updateNoteSchema } from "@/features/notes/validation";

describe("notes validation", () => {
  it("accepts rich JSON notes and preserves large study text", () => {
    const parsed = updateNoteSchema.safeParse({
      title: "Gradient notes",
      contentJson: { type: "doc", content: [{ type: "paragraph" }] },
      contentText: "chain rule ".repeat(200),
      manual: false,
    });

    expect(parsed.success).toBe(true);
  });

  it("rejects empty titles to avoid nameless autosave records", () => {
    expect(
      updateNoteSchema.safeParse({
        title: "",
        contentJson: { type: "doc" },
        contentText: "",
        manual: true,
      }).success,
    ).toBe(false);
  });
});
