"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-[var(--radius)] border border-destructive/20 bg-destructive/10 p-6">
      <h2 className="text-xl font-semibold text-destructive">Something did not load.</h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-destructive/80">
        Your saved learning data is still safe. Retry the screen; if the problem
        continues, check the health endpoint and server logs.
      </p>
      <Button className="mt-4" onClick={reset} type="button" variant="secondary">
        Retry
      </Button>
    </div>
  );
}
