"use client";

import { FormEvent, useState } from "react";
import { Download, FileText, GraduationCap, NotebookTabs } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type ReportsWorkspaceProps = {
  data: {
    subtasks: Array<{
      id: string;
      title: string;
      task: { title: string; roadmap: { title: string; goal: { title: string } } };
    }>;
    currentMonth: string;
  };
};

function openDownload(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

export function ReportsWorkspace({ data }: ReportsWorkspaceProps) {
  const [subtaskId, setSubtaskId] = useState(data.subtasks[0]?.id ?? "");

  function downloadMonthly(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    openDownload(`/api/reports/monthly?month=${form.get("month")}`);
  }

  function downloadSemester(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const start = new Date(String(form.get("start"))).toISOString();
    openDownload(`/api/reports/semester?start=${encodeURIComponent(start)}`);
  }

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius)] border border-border bg-background-secondary p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-ai">
          Learning reports
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Export proof of learning.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Clean PDFs that preserve study context: hierarchy, notes, session effort,
          quality, flagged concepts, code, equations, and images.
        </p>
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <NotebookTabs className="size-4 text-ai" />
              Subtask notes
            </CardTitle>
            <CardDescription>
              Export one focused learning unit with all notes and session context.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <select
              className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
              onChange={(event) => setSubtaskId(event.target.value)}
              value={subtaskId}
            >
              {data.subtasks.length === 0 ? (
                <option value="">No subtasks yet</option>
              ) : (
                data.subtasks.map((subtask) => (
                  <option key={subtask.id} value={subtask.id}>
                    {subtask.title}
                  </option>
                ))
              )}
            </select>
            <Button
              className="w-full"
              disabled={!subtaskId}
              onClick={() => openDownload(`/api/reports/subtasks/${subtaskId}`)}
              type="button"
            >
              <Download className="size-4" />
              Export subtask PDF
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-ai" />
              Monthly report
            </CardTitle>
            <CardDescription>
              Summarize a month of notes, focus sessions, and weak areas.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={downloadMonthly}>
              <input
                className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
                defaultValue={data.currentMonth}
                name="month"
                type="month"
              />
              <Button className="w-full" type="submit">
                <Download className="size-4" />
                Export monthly PDF
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="size-4 text-ai" />
              Semester report
            </CardTitle>
            <CardDescription>
              Generate a six-month learning archive for review or sharing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-3" onSubmit={downloadSemester}>
              <input
                className="h-10 w-full rounded-[var(--radius)] border bg-card px-3 text-sm text-foreground"
                defaultValue={`${new Date().getFullYear()}-01-01`}
                name="start"
                type="date"
              />
              <Button className="w-full" type="submit">
                <Download className="size-4" />
                Export semester PDF
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>What the PDF includes</CardTitle>
          <CardDescription>
            Goal, roadmap, task, subtask, date, time invested, session count, average
            quality, flagged concepts, note content, uploaded images, code blocks, and
            math text.
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
