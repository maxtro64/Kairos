"use client";

import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-background text-foreground">
        <main className="grid min-h-screen place-items-center px-6">
          <section className="max-w-lg rounded-[var(--radius)] border border-destructive/20 bg-destructive/10 p-6">
            <p className="text-sm uppercase tracking-[0.24em] text-destructive">
              Kairos recovery
            </p>
            <h1 className="mt-3 text-3xl font-semibold">The app hit a hard error.</h1>
            <p className="mt-3 text-sm leading-6 text-destructive/80">
              Your saved sessions and notes remain in the database or local recovery
              storage. Retry once, then check `/api/ready` and server logs if it
              continues.
            </p>
            <Button className="mt-5" onClick={reset} type="button" variant="secondary">
              Retry Kairos
            </Button>
          </section>
        </main>
      </body>
    </html>
  );
}
