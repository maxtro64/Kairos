import { z } from "zod";

export const conceptTagsSchema = z.object({
  tags: z
    .array(z.string().trim().min(2).max(40))
    .max(12)
    .transform((tags) =>
      tags.map((tag) => tag.replace(/^#/, "").toLowerCase().replace(/\s+/g, "-")),
    ),
});

export const suggestConceptsSchema = z.object({
  noteId: z.string().min(1),
});

export const crossTopicRevisionSchema = z.object({
  conceptId: z.string().min(1),
});

export const aiConceptSuggestionSchema = z.object({
  tags: z.array(z.string().trim().min(2).max(40)).min(1).max(8),
});

export const aiCrossTopicRevisionSchema = z.object({
  title: z.string().trim().min(1),
  insight: z.string().trim().min(1),
  connections: z.array(z.string().trim().min(1)).min(1).max(8),
  revisionPrompt: z.string().trim().min(1),
});
