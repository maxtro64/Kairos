import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-background px-6 text-foreground">
      <section className="max-w-md text-center">
        <p className="text-sm uppercase tracking-[0.24em] text-ai">404</p>
        <h1 className="mt-3 text-3xl font-semibold">This learning path is missing.</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          The route does not exist, or the resource moved. Head back to your dashboard and
          continue from saved context.
        </p>
        <Button asChild className="mt-5" variant="secondary">
          <Link href="/dashboard">Back to dashboard</Link>
        </Button>
      </section>
    </main>
  );
}
