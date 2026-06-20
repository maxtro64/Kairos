"use client";

import { useState, useTransition } from "react";
import { Brain, Layers, RotateCcw, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { FlashcardDifficulty } from "@/generated/prisma/client";

type NoteOption = {
  id: string;
  title: string;
  subtask: { title: string };
  conceptLinks: Array<{ concept: { id: string; tag: string; label: string } }>;
};

type FlashcardItem = {
  id: string;
  front: string;
  back: string;
  explanation: string | null;
  nextReviewAt: string | Date;
  reviewCount: number;
  subtask: { title: string };
  concept: { tag: string; label: string } | null;
};

type FlashcardsWorkspaceProps = {
  notes: NoteOption[];
  dueCards: FlashcardItem[];
  recentCards: FlashcardItem[];
};

const difficultyLabels: Record<FlashcardDifficulty, string> = {
  forgot: "Forgot",
  hard: "Hard",
  medium: "Medium",
  easy: "Easy",
};

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Request failed");
  }
  return response.json();
}

export function FlashcardsWorkspace({
  notes,
  dueCards,
  recentCards,
}: FlashcardsWorkspaceProps) {
  const [selectedNoteId, setSelectedNoteId] = useState(notes[0]?.id ?? "");
  const [queue, setQueue] = useState(dueCards);
  const [recent, setRecent] = useState(recentCards);
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const activeCard = queue[activeIndex] ?? null;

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

  function generate() {
    if (!selectedNoteId) {
      setError("Create a note first, then generate flashcards from it.");
      return;
    }

    run(async () => {
      await api("/api/flashcards", {
        method: "POST",
        body: JSON.stringify({ noteId: selectedNoteId }),
      });
      const data = (await api("/api/flashcards")) as {
        dueCards: FlashcardItem[];
        recentCards: FlashcardItem[];
      };
      setQueue(data.dueCards);
      setRecent(data.recentCards);
      setActiveIndex(0);
      setFlipped(false);
    });
  }

  function review(difficulty: FlashcardDifficulty) {
    if (!activeCard) return;
    run(async () => {
      await api(`/api/flashcards/${activeCard.id}/review`, {
        method: "POST",
        body: JSON.stringify({ difficulty }),
      });
      setQueue((current) => current.filter((card) => card.id !== activeCard.id));
      setActiveIndex(0);
      setFlipped(false);
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <aside className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="size-4 text-ai" />
              Generate cards
            </CardTitle>
            <CardDescription>AI turns notes into active recall cards.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
              onChange={(event) => setSelectedNoteId(event.target.value)}
              value={selectedNoteId}
            >
              {notes.length === 0 ? (
                <option value="">No notes available</option>
              ) : (
                notes.map((note) => (
                  <option key={note.id} value={note.id}>
                    {note.title}
                  </option>
                ))
              )}
            </select>
            <Button className="w-full" disabled={isPending} onClick={generate}>
              <Layers className="size-4" />
              Generate flashcards
            </Button>
            {error ? <p className="text-sm text-destructive">{error}</p> : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Due queue</CardTitle>
            <CardDescription>{queue.length} card(s) ready now</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {queue.length === 0 ? (
              <p className="text-sm text-muted-foreground">No due cards. Clean slate.</p>
            ) : (
              queue.map((card, index) => (
                <button
                  className={`w-full rounded-[var(--radius)] border p-3 text-left text-sm ${
                    index === activeIndex
                      ? "border-ai/20 bg-ai/10"
                      : "border-border"
                  }`}
                  key={card.id}
                  onClick={() => {
                    setActiveIndex(index);
                    setFlipped(false);
                  }}
                  type="button"
                >
                  <span className="block font-medium text-foreground">
                    {card.concept ? `#${card.concept.tag}` : card.subtask.title}
                  </span>
                  <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">
                    {card.front}
                  </span>
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </aside>

      <section className="space-y-5">
        <div className="rounded-[var(--radius)] border border-border bg-background-secondary p-5">
          <p className="text-sm uppercase tracking-[0.24em] text-ai">
            Spaced repetition
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Quick reps. Honest difficulty. Better retention.
          </h1>
        </div>

        <div className="mx-auto max-w-xl">
          {!activeCard ? (
            <Card>
              <CardHeader>
                <CardTitle>No card selected</CardTitle>
                <CardDescription>
                  Generate cards from notes or come back when reviews are due.
                </CardDescription>
              </CardHeader>
            </Card>
          ) : (
            <div className="space-y-4">
              <button
                className="[perspective:1000px] w-full"
                onClick={() => setFlipped((current) => !current)}
                type="button"
              >
                <div
                  className={`relative min-h-80 rounded-[var(--radius)] transition-transform duration-500 [transform-style:preserve-3d] ${
                    flipped ? "[transform:rotateY(180deg)]" : ""
                  }`}
                >
                  <FlashcardFace
                    eyebrow={activeCard.concept ? `#${activeCard.concept.tag}` : "Recall"}
                    text={activeCard.front}
                  />
                  <FlashcardFace
                    back
                    eyebrow="Answer"
                    text={`${activeCard.back}${
                      activeCard.explanation ? `\n\n${activeCard.explanation}` : ""
                    }`}
                  />
                </div>
              </button>

              <Button
                className="w-full"
                onClick={() => setFlipped((current) => !current)}
                variant="secondary"
              >
                <RotateCcw className="size-4" />
                Flip card
              </Button>

              {flipped ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {(["forgot", "hard", "medium", "easy"] as FlashcardDifficulty[]).map(
                    (difficulty) => (
                      <Button
                        disabled={isPending}
                        key={difficulty}
                        onClick={() => review(difficulty)}
                        variant={difficulty === "easy" ? "primary" : "secondary"}
                      >
                        {difficultyLabels[difficulty]}
                      </Button>
                    ),
                  )}
                </div>
              ) : null}
            </div>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="size-4 text-ai" />
              Recent cards
            </CardTitle>
            <CardDescription>Newest cards and their next review dates.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {recent.length === 0 ? (
              <p className="text-sm text-muted-foreground">No flashcards yet.</p>
            ) : (
              recent.map((card) => (
                <div
                  className="rounded-[var(--radius)] border border-border p-3"
                  key={card.id}
                >
                  <p className="line-clamp-2 text-sm font-medium text-foreground">
                    {card.front}
                  </p>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Next: {new Date(card.nextReviewAt).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function FlashcardFace({
  eyebrow,
  text,
  back = false,
}: {
  eyebrow: string;
  text: string;
  back?: boolean;
}) {
  return (
    <div
      className={`absolute inset-0 grid place-items-center rounded-[var(--radius)] border border-border bg-card p-7 text-center [backface-visibility:hidden] ${
        back ? "[transform:rotateY(180deg)]" : ""
      }`}
    >
      <div>
        <p className="mb-5 text-xs uppercase tracking-[0.24em] text-ai">
          {eyebrow}
        </p>
        <p className="whitespace-pre-wrap text-xl font-medium leading-8 text-foreground">
          {text}
        </p>
      </div>
    </div>
  );
}
