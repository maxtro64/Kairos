import { cn } from "@/lib/utils";

export function DashboardPanel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "learnos-card p-4 text-foreground",
        "before:pointer-events-none before:absolute before:inset-x-4 before:top-0 before:h-px before:bg-foreground/10",
        className,
      )}
    >
      {children}
    </section>
  );
}

export function PanelEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[10px] font-medium uppercase tracking-[0.22em] text-subtle-foreground">
      {children}
    </p>
  );
}

export function StatusPill({
  children,
  tone = "ai",
}: {
  children: React.ReactNode;
  tone?: "ai" | "focus" | "challenge" | "revision" | "muted";
}) {
  const tones = {
    ai: "border-ai/25 bg-ai/10 text-ai",
    focus: "border-focus/25 bg-focus/10 text-focus",
    challenge: "border-challenge/25 bg-challenge/10 text-challenge",
    revision: "border-revision/25 bg-revision/10 text-revision",
    muted: "border-border bg-secondary text-muted-foreground",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

export function ProgressRing({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const safeValue = Math.max(0, Math.min(100, value));

  return (
    <div className="relative grid size-24 place-items-center">
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: `conic-gradient(var(--ai) ${safeValue * 3.6}deg, rgba(255,255,255,0.08) 0deg)`,
        }}
      />
      <div className="absolute inset-2 rounded-full bg-[#07111d]" />
      <div className="relative text-center">
        <p className="text-xl font-semibold">{safeValue}%</p>
        <p className="text-[10px] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
