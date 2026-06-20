"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

import { useTheme } from "@/components/providers/theme-provider";

const themes = [
  {
    value: "dark",
    label: "Dark",
    description: "Deep, cinematic focus mode.",
    icon: Moon,
    preview: "bg-background",
    panel: "bg-card",
    text: "bg-primary",
    muted: "bg-muted-foreground",
  },
  {
    value: "light",
    label: "Light",
    description: "Clean, calm, productive mode.",
    icon: Sun,
    preview: "bg-background",
    panel: "bg-card-hover",
    text: "bg-primary",
    muted: "bg-muted-foreground",
  },
  {
    value: "system",
    label: "System",
    description: "Follow your device preference.",
    icon: Monitor,
    preview: "bg-background-secondary",
    panel: "bg-card",
    text: "bg-primary",
    muted: "bg-muted-foreground",
  },
] as const;

export function ThemeSettingsCard() {
  const [mounted, setMounted] = useState(false);
  const { setTheme, theme } = useTheme();

  useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  if (!mounted) {
    return (
      <section className="rounded-xl border border-border bg-card p-5 text-card-foreground">
        <div className="h-6 w-32 rounded bg-secondary" />
        <div className="mt-3 h-4 w-64 rounded bg-secondary" />
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 text-card-foreground shadow-[var(--shadow-soft)]">
      <div>
        <p className="text-xs uppercase tracking-[0.24em] text-muted-foreground">
          Appearance
        </p>
        <h2 className="mt-2 text-xl font-semibold tracking-tight">Theme</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Keep Kairos cinematic in dark mode or switch to a cleaner study surface.
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {themes.map((item) => {
          const Icon = item.icon;
          const active = theme === item.value;

          return (
            <button
              aria-pressed={active}
              className="rounded-xl border border-border bg-background p-3 text-left transition hover:bg-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              key={item.value}
              onClick={() => setTheme(item.value)}
              type="button"
            >
              <div
                className={`relative h-24 overflow-hidden rounded-lg border border-border ${item.preview}`}
              >
                <div className={`absolute left-3 top-3 h-16 w-20 rounded-md ${item.panel}`} />
                <div className={`absolute left-6 top-7 h-2 w-12 rounded ${item.text}`} />
                <div className={`absolute left-6 top-11 h-2 w-8 rounded ${item.muted}`} />
                <div className="absolute bottom-3 right-3 size-7 rounded-full bg-primary" />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Icon className="size-4" />
                  {item.label}
                </span>
                {active ? (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                    Active
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.description}</p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
