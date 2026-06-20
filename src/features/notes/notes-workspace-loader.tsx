"use client";

import dynamic from "next/dynamic";

const NotesWorkspace = dynamic(
  () => import("@/features/notes/notes-workspace").then((mod) => mod.NotesWorkspace),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-[60vh] place-items-center rounded-[var(--radius)] border border-border bg-background-secondary p-6 text-center">
        <div>
          <p className="text-sm uppercase tracking-[0.24em] text-ai">
            Loading editor
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Preparing the rich text workspace.
          </p>
        </div>
      </div>
    ),
  },
);

export function NotesWorkspaceLoader(
  props: React.ComponentProps<typeof NotesWorkspace>,
) {
  return <NotesWorkspace {...props} />;
}
