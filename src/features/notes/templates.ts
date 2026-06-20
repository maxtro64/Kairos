import type { NoteTemplate } from "@/generated/prisma/client";

export const noteTemplates: Record<
  NoteTemplate,
  { label: string; title: string; content: string }
> = {
  revision_note: {
    label: "Revision note",
    title: "Revision Note",
    content:
      "<h1>Revision Note</h1><h2>Key ideas</h2><ul><li></li></ul><h2>Weak spots</h2><p></p><h2>Next review</h2><p></p>",
  },
  problem_solving_note: {
    label: "Problem solving note",
    title: "Problem Solving Note",
    content:
      "<h1>Problem Solving Note</h1><h2>Problem</h2><p></p><h2>Approach</h2><ol><li></li></ol><h2>Mistake log</h2><p></p>",
  },
  concept_note: {
    label: "Concept note",
    title: "Concept Note",
    content:
      "<h1>Concept Note</h1><h2>Definition</h2><p></p><h2>Why it matters</h2><p></p><h2>Example</h2><p></p>",
  },
  debug_log: {
    label: "Debug log",
    title: "Debug Log",
    content:
      "<h1>Debug Log</h1><h2>What failed?</h2><p></p><h2>Root cause</h2><p></p><h2>Fix</h2><pre><code></code></pre>",
  },
};
