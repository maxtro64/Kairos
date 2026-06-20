import { describe, expect, it } from "vitest";

import { parseNoteDraft, serializeNoteDraft } from "@/features/notes/draft";

describe("notes draft recovery", () => {
  it("round-trips local note drafts", () => {
    const draft = {
      title: "Recovered note",
      contentJson: { type: "doc", content: [{ type: "paragraph" }] },
    };

    expect(parseNoteDraft(serializeNoteDraft(draft))).toEqual(draft);
  });

  it("ignores corrupted drafts without breaking the editor", () => {
    expect(parseNoteDraft("{bad json")).toBeNull();
    expect(parseNoteDraft(JSON.stringify({ title: "Missing content" }))).toBeNull();
  });
});
