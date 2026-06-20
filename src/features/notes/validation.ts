import { z } from "zod";

export const noteTemplateSchema = z.enum([
  "revision_note",
  "problem_solving_note",
  "concept_note",
  "debug_log",
]);

export const createNoteSchema = z.object({
  subtaskId: z.string().min(1),
  focusSessionId: z.string().min(1).optional().nullable(),
  template: noteTemplateSchema.default("concept_note"),
});

export const listNotesSchema = z.object({
  take: z.coerce.number().int().min(1).max(50).default(30),
  skip: z.coerce.number().int().min(0).default(0),
  q: z.string().trim().max(120).optional().default(""),
  subtaskId: z.string().trim().min(1).optional(),
  focusSessionId: z.string().trim().min(1).optional(),
});

export const updateNoteSchema = z.object({
  title: z.string().trim().min(1).max(160),
  contentJson: z.json(),
  contentText: z.string().max(200000),
  manual: z.boolean().default(false),
});
