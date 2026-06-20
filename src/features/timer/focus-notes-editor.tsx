"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Save } from "lucide-react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Mathematics } from "@tiptap/extension-mathematics";
import { common, createLowlight } from "lowlight";

import { Button } from "@/components/ui/button";

import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

type FocusNotesEditorProps = {
  disabled?: boolean;
  initialContent?: string;
  quickNote: string;
  session: {
    id: string;
    subtask: { title: string };
  } | null;
  onError: (message: string) => void;
  onAutosaveStateChange?: (state: "idle" | "saving" | "saved" | "error") => void;
};

const lowlight = createLowlight(common);

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Request failed");
  }

  return response.json();
}

export function FocusNotesEditor({
  disabled,
  initialContent,
  onAutosaveStateChange,
  onError,
  quickNote,
  session,
}: FocusNotesEditorProps) {
  const [autosaveState, setAutosaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [inlineError, setInlineError] = useState<string | null>(null);
  const lastNoteAutosave = useRef("");
  const hydratedSessionId = useRef<string | null>(null);
  const noteAutosaveInFlight = useRef(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: "Notes workspace... start writing code, math, or notes",
      }),
      Image,
      CodeBlockLowlight.configure({ lowlight }),
      Mathematics,
    ],
    editorProps: {
      attributes: {
        class:
          "min-h-[220px] rounded-xl border border-border bg-background/40 p-3 text-sm text-foreground outline-none",
      },
    },
  });

  const updateAutosaveState = useCallback((state: "idle" | "saving" | "saved" | "error") => {
    setAutosaveState(state);
    onAutosaveStateChange?.(state);
  }, [onAutosaveStateChange]);

  useEffect(() => {
    if (!editor || !session) return;
    const content = initialContent?.trim() ?? "";
    const sessionChanged = hydratedSessionId.current !== session.id;

    if (sessionChanged) {
      editor.commands.setContent(
        content
          ? {
              type: "doc",
              content: [{ type: "paragraph", content: [{ type: "text", text: content }] }],
            }
          : { type: "doc", content: [] },
      );
      hydratedSessionId.current = session.id;
      lastNoteAutosave.current = content;
      updateAutosaveState(content ? "saved" : "idle");
      return;
    }

    if (!content || lastNoteAutosave.current === content) return;

    editor.commands.setContent({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text: content }] }],
    });
    lastNoteAutosave.current = content;
    updateAutosaveState("saved");
  }, [editor, initialContent, session, updateAutosaveState]);

  async function saveFocusNotes() {
    if (!session) {
      onError("Start a focus session before saving notes.");
      return;
    }

    const contentText = editor?.getText().trim() || quickNote.trim();
    if (!contentText) {
      onError("Write a note before saving.");
      return;
    }

    try {
      setInlineError(null);
      updateAutosaveState("saving");
      await api(`/api/focus/sessions/${session.id}/notes`, {
        method: "POST",
        body: JSON.stringify({
          title: `${session.subtask.title} focus notes`,
          contentText,
        }),
      });
      lastNoteAutosave.current = contentText;
      updateAutosaveState("saved");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Could not save focus notes";
      setInlineError(message);
      updateAutosaveState("error");
      onError(message);
    }
  }

  useEffect(() => {
    if (!session || !editor) return;

    const interval = window.setInterval(() => {
      const contentText = editor.getText().trim();
      if (!contentText || contentText === lastNoteAutosave.current || noteAutosaveInFlight.current) {
        return;
      }

      noteAutosaveInFlight.current = true;
      setInlineError(null);
      updateAutosaveState("saving");
      api(`/api/focus/sessions/${session.id}/notes`, {
        method: "POST",
        body: JSON.stringify({
          title: `${session.subtask.title} focus notes`,
          contentText,
        }),
      })
        .then(() => {
          lastNoteAutosave.current = contentText;
          updateAutosaveState("saved");
        })
        .catch((caught) => {
          setInlineError(caught instanceof Error ? caught.message : "Autosave failed");
          updateAutosaveState("error");
        })
        .finally(() => {
          noteAutosaveInFlight.current = false;
        });
    }, 10_000);

    return () => window.clearInterval(interval);
  }, [editor, session, updateAutosaveState]);

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4 shadow-xl sm:p-5">
      <div className="flex items-center justify-between border-b border-white/5 pb-2">
        <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#06b6d4]">
          Notes Workspace
        </span>
        <span className="rounded border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[9px] text-emerald-400">
          {autosaveState === "saving"
            ? "Saving..."
            : autosaveState === "saved"
              ? "Saved"
              : autosaveState === "error"
                ? "Save failed"
                : "Autosave ready"}
        </span>
      </div>

      <div className="space-y-3">
        <EditorContent editor={editor} />
        {inlineError ? (
          <p className="rounded-lg border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive">
            {inlineError}
          </p>
        ) : null}
        <div className="flex items-center justify-between border-t border-white/5 pt-2">
          <span className="text-[10px] text-gray-500">Supports: Code, Math, Images</span>
          <Button
            className="h-8 rounded-lg border-white/10 text-[10px]"
            disabled={disabled}
            onClick={saveFocusNotes}
            size="sm"
            variant="secondary"
          >
            <Save className="mr-1 size-3" /> Save Draft
          </Button>
        </div>
      </div>
    </div>
  );
}
