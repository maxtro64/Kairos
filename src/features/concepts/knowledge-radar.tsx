"use client";

import { useState, useTransition } from "react";
import { BrainCircuit, Flag, Network, RefreshCw, Radar } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type RadarConcept = {
  id: string;
  tag: string;
  label: string;
  noteCount: number;
  sessionCount: number;
  challengeCount: number;
  roadmapCount: number;
  connectedConceptCount: number;
  weakCount: number;
  flaggedCount: number;
  revisionDue: boolean;
  roadmaps: Array<{ id: string; title: string; goal: string }>;
};

type CrossTopicRevision = {
  title: string;
  insight: string;
  connections: string[];
  revisionPrompt: string;
};

export function KnowledgeRadar({ concepts }: { concepts: RadarConcept[] }) {
  const [selected, setSelected] = useState<RadarConcept | null>(concepts[0] ?? null);
  const [revision, setRevision] = useState<CrossTopicRevision | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function crossTopic() {
    if (!selected) return;
    setError(null);
    startTransition(async () => {
      try {
        const response = await fetch(`/api/concepts/${selected.id}/cross-topic`, {
          method: "POST",
        });
        if (!response.ok) throw new Error("Could not generate cross-topic revision");
        const body = (await response.json()) as { revision: CrossTopicRevision };
        setRevision(body.revision);
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[340px_1fr]">
      <aside className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Radar className="size-4 text-ai" />
              Knowledge Radar
            </CardTitle>
            <CardDescription>
              Spot the same idea wearing different subject costumes.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {concepts.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No concepts yet. Tag notes or subtasks with handles like #gradient.
              </p>
            ) : (
              concepts.map((concept) => (
                <button
                  className={`w-full rounded-[var(--radius)] border p-3 text-left transition-colors ${
                    selected?.id === concept.id
                      ? "border-ai/20 bg-ai/10"
                      : "border-border hover:border-border"
                  }`}
                  key={concept.id}
                  onClick={() => {
                    setSelected(concept);
                    setRevision(null);
                  }}
                  type="button"
                >
                  <span className="block text-sm font-semibold text-foreground">
                    #{concept.tag}
                  </span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {concept.roadmapCount} roadmap(s), {concept.noteCount} note(s)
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
            Concept linking
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
            “I have been learning the same idea in different forms.”
          </h1>
        </div>

        {!selected ? (
          <Card>
            <CardHeader>
              <CardTitle>No concept selected</CardTitle>
              <CardDescription>
                Tag your first note or subtask to start the radar.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BrainCircuit className="size-4 text-ai" />#{selected.tag}
                </CardTitle>
                <CardDescription>{selected.label}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-4">
                <Signal icon={Flag} label="Flagged" value={selected.flaggedCount} />
                <Signal icon={Network} label="Connected" value={selected.roadmapCount} />
                <Signal
                  icon={RefreshCw}
                  label="Revision due"
                  value={selected.revisionDue ? "Yes" : "No"}
                />
                <Signal icon={Radar} label="Weak areas" value={selected.weakCount} />
              </CardContent>
            </Card>

            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Related roadmaps</CardTitle>
                  <CardDescription>
                    Same concept across different learning paths.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {selected.roadmaps.map((roadmap) => (
                    <div
                      className="rounded-[var(--radius)] border border-border p-3"
                      key={roadmap.id}
                    >
                      <p className="text-sm font-medium text-foreground">{roadmap.title}</p>
                      <p className="mt-1 text-xs text-muted-foreground">{roadmap.goal}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Cross-topic revision</CardTitle>
                  <CardDescription>
                    Generate a bridge across notes, sessions, challenges, and roadmaps.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button disabled={isPending} onClick={crossTopic}>
                    Generate cross-topic revision
                  </Button>
                  {error ? <p className="text-sm text-destructive">{error}</p> : null}
                  {revision ? (
                    <div className="space-y-3 rounded-[var(--radius)] border border-ai/20 bg-ai/10 p-3">
                      <p className="font-medium text-foreground">{revision.title}</p>
                      <p className="text-sm leading-6 text-muted-foreground">
                        {revision.insight}
                      </p>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        {revision.connections.map((item) => (
                          <li key={item}>- {item}</li>
                        ))}
                      </ul>
                      <p className="text-sm text-ai">
                        Recall: {revision.revisionPrompt}
                      </p>
                    </div>
                  ) : null}
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Signal({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Radar;
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-[var(--radius)] border border-border p-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon className="size-4 text-ai" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
    </div>
  );
}
