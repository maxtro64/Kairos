import type { JSONContent } from "@tiptap/react";

export type NoteDraft = {
  title: string;
  contentJson: JSONContent;
};

export function serializeNoteDraft(draft: NoteDraft) {
  return JSON.stringify(draft);
}

export function parseNoteDraft(stored: string | null) {
  if (!stored) return null;

  try {
    const parsed = JSON.parse(stored) as Partial<NoteDraft>;
    if (!parsed.title || !parsed.contentJson) return null;
    return parsed as NoteDraft;
  } catch {
    return null;
  }
}
