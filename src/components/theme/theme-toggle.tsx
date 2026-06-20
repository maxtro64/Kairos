"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/providers/theme-provider";

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const { resolvedTheme, setTheme, theme } = useTheme();

  useEffect(() => {
    const id = window.setTimeout(() => setMounted(true), 0);
    return () => window.clearTimeout(id);
  }, []);

  const activeOption = useMemo(
    () => options.find((option) => option.value === (theme ?? "dark")) ?? options[1],
    [theme],
  );
  const ActiveIcon = activeOption.icon;

  if (!mounted) {
    return (
      <Button aria-label="Theme" disabled size="icon" type="button" variant="ghost">
        <Moon className="size-4" />
      </Button>
    );
  }

  return (
    <div className="relative">
      <Button
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Theme: ${activeOption.label}`}
        onClick={() => setOpen((value) => !value)}
        size="icon"
        type="button"
        variant="secondary"
      >
        <motion.span
          animate={{ rotate: resolvedTheme === "light" ? 0 : -18, scale: 1 }}
          initial={false}
          transition={{ duration: 0.2 }}
        >
          <ActiveIcon className="size-4" />
        </motion.span>
      </Button>

      <AnimatePresence>
        {open ? (
          <motion.div
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className="absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-[var(--shadow-soft)]"
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            role="menu"
            transition={{ duration: 0.16 }}
          >
            {options.map((option) => {
              const Icon = option.icon;
              const active = theme === option.value;
              return (
                <button
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:bg-secondary focus-visible:text-foreground focus-visible:outline-none"
                  key={option.value}
                  onClick={() => {
                    setTheme(option.value);
                    setOpen(false);
                  }}
                  role="menuitemradio"
                  type="button"
                  aria-checked={active}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="size-4" />
                    {option.label}
                  </span>
                  {active ? <Check className="size-4" /> : null}
                </button>
              );
            })}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
