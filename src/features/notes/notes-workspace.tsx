"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import type { JSONContent } from "@tiptap/react";
import {
  AlertTriangle,
  Bold,
  Brain,
  Clock3,
  Code2,
  Heading1,
  Heading2,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Save,
  Search,
  Sigma,
  Sparkles,
  Tags,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { parseNoteDraft, serializeNoteDraft } from "@/features/notes/draft";
import type { RichNoteEditorApi } from "@/features/notes/rich-note-editor";
import { noteTemplates } from "@/features/notes/templates";
import type { NoteTemplate } from "@/generated/prisma/client";
import { DoubtsManager } from "./doubts-manager";

const RichNoteEditor = dynamic(
  () => import("@/features/notes/rich-note-editor").then((mod) => mod.RichNoteEditor),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-[56vh] place-items-center text-sm text-muted-foreground">
        Loading rich editor...
      </div>
    ),
  },
);

type SubtaskOption = {
  id: string;
  title: string;
  taskTitle: string;
  roadmapTitle: string;
  goalTitle: string;
};

type NoteListItem = {
  id: string;
  title: string;
  template: NoteTemplate;
  updatedAt: string | Date;
  subtask: {
    title: string;
    task: {
      title: string;
      roadmap: {
        title: string;
        goal: { title: string };
      };
    };
  };
  focusSession?: { id: string; startedAt: string | Date; status: string } | null;
  _count?: { assets: number };
};

type NotesWorkspaceProps = {
  subtasks: SubtaskOption[];
  notes: NoteListItem[];
  activeSession: { id: string; subtaskId: string } | null;
};

type LoadedNote = {
  id: string;
  title: string;
  template: NoteTemplate;
  contentJson: JSONContent;
  contentText: string;
  subtaskId: string;
  focusSessionId?: string | null;
  subtask: {
    title: string;
    task: {
      title: string;
      roadmap: {
        title: string;
        goal: { title: string };
      };
    };
  };
  focusSession?: { id: string; startedAt: string | Date; status: string } | null;
  assets?: { id: string; url: string; mimeType: string; sizeBytes: number }[];
};

const noteDraftKey = "kairos.noteDraft";

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers:
      init?.body instanceof FormData
        ? init.headers
        : {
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

export function NotesWorkspace({ subtasks, notes, activeSession }: NotesWorkspaceProps) {
  const [noteList, setNoteList] = useState(notes);
  const [selectedNoteId, setSelectedNoteId] = useState(notes[0]?.id ?? "");
  const [selectedSubtaskId, setSelectedSubtaskId] = useState(
    activeSession?.subtaskId ?? subtasks[0]?.id ?? "",
  );
  const [template, setTemplate] = useState<NoteTemplate>("concept_note");
  const [loadedNote, setLoadedNote] = useState<LoadedNote | null>(null);
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState("No note selected");
  const [conceptTags, setConceptTags] = useState("");
  const [search, setSearch] = useState("");
  const [filterSubtaskId, setFilterSubtaskId] = useState("");
  const [sessionOnly, setSessionOnly] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [editorContent, setEditorContent] = useState<JSONContent | string | null>(null);
  const [editorApi, setEditorApi] = useState<RichNoteEditorApi | null>(null);
  const lastSavedJson = useRef("");

  const selectedSubtask = useMemo(
    () => subtasks.find((subtask) => subtask.id === selectedSubtaskId),
    [selectedSubtaskId, subtasks],
  );

  const refreshNotes = useCallback(async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set("q", search.trim());
    if (filterSubtaskId) params.set("subtaskId", filterSubtaskId);
    if (sessionOnly && activeSession?.id) params.set("focusSessionId", activeSession.id);
    const context = (await api(`/api/notes?${params.toString()}`)) as {
      notes: NoteListItem[];
    };
    setNoteList(context.notes);
    if (context.notes.length > 0 && !context.notes.some((note) => note.id === selectedNoteId)) {
      setSelectedNoteId(context.notes[0].id);
    }
    if (context.notes.length === 0) {
      setSelectedNoteId("");
      setLoadedNote(null);
      setTitle("");
      setEditorContent(null);
      editorApi?.clearContent();
      setSaveState("No note selected");
    }
  }, [activeSession?.id, editorApi, filterSubtaskId, search, selectedNoteId, sessionOnly]);

  const saveNote = useCallback(
    async (manual: boolean) => {
      if (!editorApi || !loadedNote) return;

      const contentJson = editorApi.getJson();
      const serialized = JSON.stringify(contentJson);
      if (!manual && serialized === lastSavedJson.current) return;

      setSaveState(manual ? "Saving..." : "Autosaving...");
      await api(`/api/notes/${loadedNote.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: title || "Untitled note",
          contentJson,
          contentText: editorApi.getText(),
          manual,
        }),
      });
      lastSavedJson.current = serialized;
      localStorage.removeItem(`${noteDraftKey}.${loadedNote.id}`);
      setSaveState(manual ? "Saved manually" : "Autosaved");
    },
    [editorApi, loadedNote, title],
  );

  async function uploadImage(file: File) {
    if (!editorApi) return;
    setSaveState("Uploading image...");
    const formData = new FormData();
    formData.append("file", file);
    if (loadedNote?.id) formData.append("noteId", loadedNote.id);
    const data = (await api("/api/notes/images", {
      method: "POST",
      body: formData,
    })) as { asset: { url: string } };
    editorApi.setImage(data.asset.url);
    setSaveState("Image inserted");
  }

  useEffect(() => {
    if (!selectedNoteId) return;
    let cancelled = false;
    window.setTimeout(() => setSaveState("Loading note..."), 0);
    api(`/api/notes/${selectedNoteId}`).then((data: { note: LoadedNote }) => {
      if (cancelled) return;
      setLoadedNote(data.note);
      setTitle(data.note.title);
      setConceptTags("");
      const draft = localStorage.getItem(`${noteDraftKey}.${data.note.id}`);
      if (draft) {
        const parsed = parseNoteDraft(draft);
        if (parsed) {
          setEditorContent(parsed.contentJson);
          editorApi?.setContent(parsed.contentJson);
          setTitle(parsed.title);
          lastSavedJson.current = JSON.stringify(data.note.contentJson);
          setSaveState("Recovered unsaved local draft");
        } else {
          localStorage.removeItem(`${noteDraftKey}.${data.note.id}`);
          setEditorContent(data.note.contentJson);
          editorApi?.setContent(data.note.contentJson);
          lastSavedJson.current = JSON.stringify(data.note.contentJson);
          setSaveState("Loaded");
        }
      } else {
        setEditorContent(data.note.contentJson);
        editorApi?.setContent(data.note.contentJson);
        lastSavedJson.current = JSON.stringify(data.note.contentJson);
        setSaveState("Loaded");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [editorApi, selectedNoteId]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      run(refreshNotes);
    }, 250);
    return () => window.clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterSubtaskId, search, sessionOnly]);

  useEffect(() => {
    if (!editorApi || !loadedNote) return;

    const persistDraft = () => {
      localStorage.setItem(
        `${noteDraftKey}.${loadedNote.id}`,
        serializeNoteDraft({ title, contentJson: editorApi.getJson() }),
      );
    };

    const interval = window.setInterval(persistDraft, 3000);
    window.addEventListener("beforeunload", persistDraft);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("beforeunload", persistDraft);
    };
  }, [editorApi, loadedNote, title]);

  useEffect(() => {
    if (!editorApi || !loadedNote) return;
    const interval = window.setInterval(() => {
      void saveNote(false);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [editorApi, loadedNote, saveNote]);

  function run(operation: () => Promise<void>) {
    setError(null);
    startTransition(async () => {
      try {
        await operation();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  function createNote() {
    if (!selectedSubtaskId) {
      setError("Create a subtask first. Every note belongs to a subtask.");
      return;
    }

    run(async () => {
      const data = (await api("/api/notes", {
        method: "POST",
        body: JSON.stringify({
          subtaskId: selectedSubtaskId,
          focusSessionId:
            activeSession?.subtaskId === selectedSubtaskId ? activeSession.id : null,
          template,
        }),
      })) as { note: { id: string; title: string; template: NoteTemplate } };
      await refreshNotes();
      setSelectedNoteId(data.note.id);
      setTitle(noteTemplates[template].title);
      setEditorContent(noteTemplates[template].content);
      editorApi?.setContent(noteTemplates[template].content);
      const loaded = (await api(`/api/notes/${data.note.id}`)) as { note: LoadedNote };
      setLoadedNote(loaded.note);
      setSaveState("Template ready");
    });
  }

  function deleteSelectedNote() {
    if (!loadedNote) return;
    run(async () => {
      await api(`/api/notes/${loadedNote.id}`, { method: "DELETE" });
      localStorage.removeItem(`${noteDraftKey}.${loadedNote.id}`);
      setLoadedNote(null);
      setSelectedNoteId("");
      setTitle("");
      setEditorContent(null);
      editorApi?.clearContent();
      await refreshNotes();
      setSaveState("Note deleted");
    });
  }

  function saveConceptTags() {
    if (!loadedNote) return;
    run(async () => {
      await api(`/api/concepts/notes/${loadedNote.id}`, {
        method: "POST",
        body: JSON.stringify({
          tags: conceptTags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
        }),
      });
      setSaveState("Concept tags saved");
    });
  }

  function suggestConceptTags() {
    if (!loadedNote) return;
    run(async () => {
      const data = (await api("/api/concepts/suggest", {
        method: "POST",
        body: JSON.stringify({ noteId: loadedNote.id }),
      })) as { tags: string[] };
      setConceptTags(data.tags.map((tag) => `#${tag}`).join(", "));
      setSaveState("AI suggested concept tags");
    });
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-12rem] top-[-10rem] size-[34rem] rounded-full bg-ai/18 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-revision/12 blur-[130px]" />

      <div className="relative grid min-w-0 gap-4 xl:grid-cols-[minmax(16rem,19.5rem)_minmax(0,1fr)] 2xl:grid-cols-[minmax(17rem,19.5rem)_minmax(0,1fr)_minmax(18rem,20rem)]">
        <aside className="space-y-4">
          <NotePanel>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Sparkles className="size-4 text-ai" />
              Create study note
            </div>
            <p className="mb-4 text-sm leading-6 text-white/50">
              Every note belongs to a subtask and can become revision/challenge context.
            </p>
            <select
              className="h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-ai/60"
              onChange={(event) => setSelectedSubtaskId(event.target.value)}
              value={selectedSubtaskId}
            >
              {subtasks.length === 0 ? (
                <option value="">No subtasks available</option>
              ) : (
                subtasks.map((subtask) => (
                  <option key={subtask.id} value={subtask.id}>
                    {subtask.goalTitle} / {subtask.title}
                  </option>
                ))
              )}
            </select>
            <select
              className="mt-3 h-11 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-ai/60"
              onChange={(event) => setTemplate(event.target.value as NoteTemplate)}
              value={template}
            >
              {Object.entries(noteTemplates).map(([key, item]) => (
                <option key={key} value={key}>
                  {item.label}
                </option>
              ))}
            </select>
            <Button className="mt-3 w-full" disabled={isPending} onClick={createNote} variant="ai">
              New note
            </Button>
            {selectedSubtask ? (
              <p className="mt-3 text-xs leading-5 text-white/45">
                {selectedSubtask.goalTitle} / {selectedSubtask.roadmapTitle} /{" "}
                {selectedSubtask.taskTitle}
              </p>
            ) : null}
          </NotePanel>

          <NotePanel>
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">My notes</p>
                <p className="mt-1 text-xs text-white/40">{noteList.length} saved note(s)</p>
              </div>
              <Brain className="size-4 text-revision" />
            </div>
            <div className="mb-3 space-y-2">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/35" />
                <Input
                  className="border-white/10 bg-white/[0.04] pl-9 text-white placeholder:text-white/35"
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search notes..."
                  value={search}
                />
              </label>
              <select
                className="h-10 w-full rounded-2xl border border-white/10 bg-white/[0.04] px-3 text-sm text-white outline-none focus:border-ai/60"
                onChange={(event) => setFilterSubtaskId(event.target.value)}
                value={filterSubtaskId}
              >
                <option value="">All learning nodes</option>
                {subtasks.map((subtask) => (
                  <option key={subtask.id} value={subtask.id}>
                    {subtask.title}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs text-white/55">
                <input
                  checked={sessionOnly}
                  className="accent-ai"
                  disabled={!activeSession}
                  onChange={(event) => setSessionOnly(event.target.checked)}
                  type="checkbox"
                />
                Current focus session only
              </label>
            </div>
            <div className="space-y-2">
            {noteList.length === 0 ? (
              <p className="text-sm text-white/45">
                No notes match this view. Create one from a subtask or clear filters.
              </p>
            ) : (
              noteList.map((note) => (
                <button
                  className={`w-full rounded-2xl border p-3 text-left text-sm transition-colors ${
                    selectedNoteId === note.id
                      ? "border-ai/30 bg-ai/10"
                      : "border-white/10 bg-white/[0.03] hover:bg-white/[0.06]"
                  }`}
                  key={note.id}
                  onClick={() => setSelectedNoteId(note.id)}
                  type="button"
                >
                  <span className="block truncate font-medium text-white">{note.title}</span>
                  <span className="mt-1 block truncate text-xs text-white/40">
                    {note.subtask.title}
                  </span>
                  <span className="mt-2 flex items-center gap-2 text-[11px] text-white/35">
                    {note._count?.assets ? (
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="size-3" />
                        {note._count.assets}
                      </span>
                    ) : null}
                    {note.focusSession ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock3 className="size-3" />
                        Session
                      </span>
                    ) : null}
                  </span>
                </button>
              ))
            )}
            </div>
          </NotePanel>
        </aside>

        <main className="min-h-[34rem] min-w-0 rounded-[1.35rem] border border-white/10 bg-white/[0.035] p-3 shadow-[var(--shadow-panel)] backdrop-blur-2xl sm:p-4 xl:min-h-[720px]">
          <div className="flex flex-col gap-4 border-b border-white/10 pb-4">
          <Input
            className="border-0 bg-transparent px-0 text-2xl font-semibold text-white placeholder:text-white/30 sm:text-4xl"
            disabled={!loadedNote}
            onChange={(event) => {
              setTitle(event.target.value);
              setSaveState("Unsaved changes");
            }}
            placeholder="Untitled note"
            value={title}
          />
          <div className="learnos-scrollbar flex max-w-full items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <ToolbarButton
              label="H1"
              onClick={() => editorApi?.toggleHeading(1)}
            >
              <Heading1 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="H2"
              onClick={() => editorApi?.toggleHeading(2)}
            >
              <Heading2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Bold"
              onClick={() => editorApi?.toggleBold()}
            >
              <Bold className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Italic"
              onClick={() => editorApi?.toggleItalic()}
            >
              <Italic className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Bullet list"
              onClick={() => editorApi?.toggleBulletList()}
            >
              <List className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Ordered list"
              onClick={() => editorApi?.toggleOrderedList()}
            >
              <ListOrdered className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Code block"
              onClick={() => editorApi?.toggleCodeBlock()}
            >
              <Code2 className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Equation"
              onClick={() =>
                editorApi?.insertContent("$x^2 + y^2 = z^2$")
              }
            >
              <Sigma className="size-4" />
            </ToolbarButton>
            <ToolbarButton
              label="Image"
              onClick={() => document.getElementById("note-image-input")?.click()}
            >
              <ImageIcon className="size-4" />
            </ToolbarButton>
            <input
              className="hidden"
              id="note-image-input"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void uploadImage(file);
              }}
              type="file"
              accept="image/*"
            />
            <Button
              className="ml-auto"
              disabled={!loadedNote || isPending}
              onClick={() => run(() => saveNote(true))}
              size="sm"
              type="button"
            >
              <Save className="size-4" />
              Save
            </Button>
            <Button
              disabled={!loadedNote || isPending}
              onClick={deleteSelectedNote}
              size="sm"
              type="button"
              variant="destructive"
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
          <div className="flex items-center justify-between text-xs text-white/40">
            <span>{saveState}</span>
            <span>Autosaves every 10 seconds</span>
          </div>
        </div>
        {error ? (
          <p className="mt-4 rounded-2xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {loadedNote ? (
          <div className="mt-4 min-h-[24rem] rounded-[1.2rem] border border-white/10 bg-black/20 px-3 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] sm:min-h-[58vh] sm:px-5">
            <RichNoteEditor
              content={editorContent}
              disabled={isPending}
              onChange={(contentJson) => {
                setEditorContent(contentJson);
                setSaveState("Unsaved changes");
              }}
              onImageUpload={(file) => void uploadImage(file)}
              onReady={setEditorApi}
            />
          </div>
        ) : (
          <div className="grid min-h-[58vh] place-items-center text-center">
            <div>
              <FileEmptyIcon />
              <p className="mt-4 text-sm text-white/45">Select or create a note to start writing.</p>
            </div>
          </div>
        )}
        </main>

        <aside className="space-y-4 xl:col-span-2 2xl:col-span-1">
          <DoubtsManager activeSession={activeSession} subtasks={subtasks} />
          <NotePanel>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Sparkles className="size-4 text-ai" />
              AI revision side panel
            </div>
            <p className="text-sm leading-6 text-white/60">
              Kairos will use this note with sessions, confusion flags, and challenge
              history to generate revision prompts.
            </p>
            <div className="mt-4 rounded-2xl border border-ai/20 bg-ai/10 p-3">
              <p className="text-xs uppercase tracking-[0.18em] text-ai">Revision highlight</p>
              <p className="mt-2 text-sm leading-6 text-white/70">
                Mark unclear ideas with concept tags so they can resurface in revision.
              </p>
            </div>
          </NotePanel>

          <NotePanel>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium">
              <Tags className="size-4 text-revision" />
              Concept tags
            </div>
            {loadedNote ? (
              <div className="space-y-2">
                <Input
                  className="border-white/10 bg-white/[0.04] text-white placeholder:text-white/35"
                  onChange={(event) => setConceptTags(event.target.value)}
                  placeholder="#gradient, #chain-rule"
                  value={conceptTags}
                />
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={suggestConceptTags} type="button" variant="secondary">
                    Suggest
                  </Button>
                  <Button onClick={saveConceptTags} type="button" variant="ai">
                    Save
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-sm text-white/45">Open a note to tag concepts.</p>
            )}
          </NotePanel>

          <NotePanel>
            <div className="mb-3 flex items-center gap-2 text-sm font-medium">
              <AlertTriangle className="size-4 text-challenge" />
              Linked context
            </div>
            {loadedNote ? (
              <div className="space-y-2 text-sm text-white/60">
                <ContextRow icon={<Link2 className="size-3.5" />} label="Goal">
                  {loadedNote.subtask.task.roadmap.goal.title}
                </ContextRow>
                <ContextRow icon={<Link2 className="size-3.5" />} label="Roadmap">
                  {loadedNote.subtask.task.roadmap.title}
                </ContextRow>
                <ContextRow icon={<Link2 className="size-3.5" />} label="Task">
                  {loadedNote.subtask.task.title}
                </ContextRow>
                <ContextRow icon={<Link2 className="size-3.5" />} label="Subtask">
                  {loadedNote.subtask.title}
                </ContextRow>
              </div>
            ) : (
              <p className="text-sm text-white/45">Open a note to see its learning node.</p>
            )}
          </NotePanel>

          <NotePanel>
            <p className="text-sm font-medium">Note metadata</p>
            {loadedNote ? (
              <div className="mt-3 space-y-2 text-sm text-white/55">
                <ContextRow icon={<Clock3 className="size-3.5" />} label="Session">
                  {loadedNote.focusSession
                    ? `${loadedNote.focusSession.status} session`
                    : "No linked session"}
                </ContextRow>
                <ContextRow icon={<ImageIcon className="size-3.5" />} label="Images">
                  {loadedNote.assets?.length ?? 0}
                </ContextRow>
                <ContextRow icon={<Brain className="size-3.5" />} label="AI context">
                  Ready for revision and challenge generation
                </ContextRow>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-6 text-white/50">
                Start a focus session or open a note to link study context.
              </p>
            )}
          </NotePanel>
        </aside>
      </div>
    </div>
  );
}

function ToolbarButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      aria-label={label}
      className="grid size-9 place-items-center rounded-xl border border-white/10 bg-white/[0.03] text-white/45 transition-colors hover:border-ai/30 hover:bg-ai/10 hover:text-white"
      onClick={onClick}
      title={label}
      type="button"
    >
      {children}
    </button>
  );
}

function NotePanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`min-w-0 rounded-[1.35rem] border border-white/10 bg-white/[0.035] p-4 text-foreground shadow-[var(--shadow-panel)] backdrop-blur-2xl transition hover:border-white/15 hover:bg-white/[0.045] ${className ?? ""}`}
    >
      {children}
    </section>
  );
}

function ContextRow({
  children,
  icon,
  label,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
      <div className="mb-1 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.16em] text-white/35">
        {icon}
        {label}
      </div>
      <div className="text-sm leading-5 text-white/65">{children}</div>
    </div>
  );
}

function FileEmptyIcon() {
  return (
    <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-white/45">
      <Sparkles className="size-6" />
    </div>
  );
}
