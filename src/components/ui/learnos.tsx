import * as React from "react";

import { cn } from "@/lib/utils";

type LearnOSPanelProps = React.ComponentProps<"section"> & {
  glow?: "ai" | "focus" | "challenge" | "revision" | "none";
};

function LearnOSPanel({ children, className, glow = "ai", ...props }: LearnOSPanelProps) {
  const glowColor = {
    ai: "var(--ai)",
    focus: "var(--focus)",
    challenge: "var(--challenge)",
    revision: "var(--revision)",
    none: "transparent",
  }[glow];

  return (
    <section
      className={cn("learnos-panel p-4 sm:p-5", className)}
      style={{ "--learnos-glow": glowColor } as React.CSSProperties}
      {...props}
    >
      <div className="relative z-10">{children}</div>
    </section>
  );
}

function LearnOSCard({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("learnos-card p-4", className)} {...props} />;
}

function LearnOSKicker({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("learnos-kicker", className)} {...props} />;
}

function LearnOSSectionTitle({
  children,
  className,
  eyebrow,
  action,
}: React.ComponentProps<"div"> & {
  eyebrow?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow ? <LearnOSKicker>{eyebrow}</LearnOSKicker> : null}
        <h2 className="mt-1 truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {children}
        </h2>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

function LearnOSMetric({
  icon: Icon,
  label,
  value,
  delta,
  tone = "ai",
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  delta?: string;
  tone?: "ai" | "focus" | "challenge" | "revision" | "success";
}) {
  const toneClass = {
    ai: "text-ai",
    focus: "text-focus",
    challenge: "text-challenge",
    revision: "text-revision",
    success: "text-success",
  }[tone];

  return (
    <LearnOSCard>
      <div className={cn("flex items-center gap-2", toneClass)}>
        <Icon className="size-4" />
        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">{label}</span>
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
      {delta ? <p className={cn("mt-1 text-[10px] font-bold", toneClass)}>{delta}</p> : null}
    </LearnOSCard>
  );
}

function LearnOSListItem({
  children,
  tone = "ai",
  marker,
}: {
  children: React.ReactNode;
  tone?: "ai" | "focus" | "challenge" | "revision" | "success" | "danger";
  marker?: React.ReactNode;
}) {
  const toneClass = {
    ai: "bg-ai/15 text-ai",
    focus: "bg-focus/15 text-focus",
    challenge: "bg-challenge/15 text-challenge",
    revision: "bg-revision/15 text-revision",
    success: "bg-success/15 text-success",
    danger: "bg-destructive/15 text-destructive",
  }[tone];

  return (
    <div className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card/60 p-3">
      <span className={cn("grid size-7 shrink-0 place-items-center rounded-full text-xs font-black", toneClass)}>
        {marker}
      </span>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export { LearnOSCard, LearnOSKicker, LearnOSListItem, LearnOSMetric, LearnOSPanel, LearnOSSectionTitle };
