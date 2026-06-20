"use client";

import { useEffect, useState, useTransition } from "react";
import {
  Bell,
  Bot,
  Brain,
  Lock,
  Palette,
  Save,
  Shield,
  SlidersHorizontal,
  User,
} from "lucide-react";

import { useTheme } from "@/components/providers/theme-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SettingsView } from "@/features/settings/service";
import { cn } from "@/lib/utils";

type Section =
  | "profile"
  | "appearance"
  | "learning"
  | "ai"
  | "notifications"
  | "privacy"
  | "security"
  | "account";

const sections: Array<{ id: Section; label: string; icon: typeof User }> = [
  { id: "profile", label: "Profile", icon: User },
  { id: "appearance", label: "Theme", icon: Palette },
  { id: "learning", label: "Learning Mode", icon: Brain },
  { id: "ai", label: "AI Provider", icon: Bot },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "privacy", label: "Privacy", icon: Shield },
  { id: "security", label: "Security", icon: Lock },
  { id: "account", label: "Account", icon: SlidersHorizontal },
];

async function patchSettings(payload: unknown) {
  const response = await fetch("/api/settings", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(body?.error ?? "Settings save failed");
  }
  return response.json() as Promise<SettingsView>;
}

export function SettingsDashboard({ data }: { data: SettingsView }) {
  const [activeSection, setActiveSection] = useState<Section>("profile");
  const [settings, setSettings] = useState(data);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { setTheme, theme } = useTheme();

  useEffect(() => {
    if (settings.theme !== theme) {
      setTheme(settings.theme);
    }
  }, [setTheme, settings.theme, theme]);

  function save(payload: unknown) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      try {
        const next = await patchSettings(payload);
        setSettings(next);
        if ("theme" in (payload as Record<string, unknown>) && next.theme) {
          setTheme(next.theme);
        }
        setMessage("Settings saved.");
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  return (
    <div className="learnos-panel p-4 text-foreground sm:p-5" style={{ "--learnos-glow": "var(--ai)" } as React.CSSProperties}>
      <div className="pointer-events-none absolute left-[-14rem] top-[-12rem] size-[34rem] rounded-full bg-ai/18 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-[-14rem] right-[-12rem] size-[36rem] rounded-full bg-revision/10 blur-[130px]" />

      <div className="relative space-y-5">
        <section className="learnos-card p-5">
          <p className="text-[10px] uppercase tracking-[0.24em] text-ai">Control room</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
            Tune Kairos around how you learn.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-white/55">
            Settings persist server-side. Theme also stays local for no-flash rendering.
            Learning mode changes mission behavior.
          </p>
          {message ? <p className="mt-4 text-sm text-focus">{message}</p> : null}
          {error ? <p className="mt-4 text-sm text-destructive">{error}</p> : null}
        </section>

        <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
          <aside className="learnos-card p-3">
            {sections.map((section) => {
              const Icon = section.icon;
              const active = activeSection === section.id;
              return (
                <button
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition",
                    active
                      ? "border border-ai/25 bg-ai/15 text-white"
                      : "text-white/50 hover:bg-white/[0.04] hover:text-white",
                  )}
                  key={section.id}
                  onClick={() => setActiveSection(section.id)}
                  type="button"
                >
                  <Icon className={cn("size-4", active ? "text-ai" : "text-white/35")} />
                  {section.label}
                </button>
              );
            })}
          </aside>

          <main>
            {activeSection === "profile" ? (
              <ProfileSection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "appearance" ? (
              <ThemeSection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "learning" ? (
              <LearningSection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "ai" ? (
              <AISection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "notifications" ? (
              <NotificationsSection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "privacy" ? (
              <PrivacySection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "security" ? (
              <SecuritySection data={settings} disabled={isPending} onSave={save} />
            ) : null}
            {activeSection === "account" ? <AccountSection data={settings} /> : null}
          </main>
        </div>
      </div>
    </div>
  );
}

function ProfileSection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [name, setName] = useState(data.profile.name);
  const [goal, setGoal] = useState(data.profile.mainLearningGoal);
  const [level, setLevel] = useState(data.profile.currentLevel);
  const [dailyTarget, setDailyTarget] = useState(data.profile.dailyStudyTarget);
  const [subjects, setSubjects] = useState(data.profile.subjects.join(", "));

  return (
    <Panel title="Profile" eyebrow="Identity">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Display name">
          <Input value={name} onChange={(event) => setName(event.target.value)} />
        </Field>
        <Field label="Current level">
          <Input value={level ?? ""} onChange={(event) => setLevel(event.target.value)} />
        </Field>
        <Field className="sm:col-span-2" label="Main learning goal">
          <Input value={goal ?? ""} onChange={(event) => setGoal(event.target.value)} />
        </Field>
        <Field label="Daily study target hours">
          <Input
            min={0}
            max={16}
            type="number"
            value={dailyTarget ?? 1}
            onChange={(event) => setDailyTarget(Number(event.target.value))}
          />
        </Field>
        <Field label="Subjects">
          <Input value={subjects} onChange={(event) => setSubjects(event.target.value)} />
        </Field>
      </div>
      <SaveButton
        disabled={disabled}
        onClick={() =>
          onSave({
            profile: {
              name,
              mainLearningGoal: goal,
              currentLevel: level,
              dailyStudyTarget: dailyTarget,
              subjects: subjects
                .split(",")
                .map((item) => item.trim())
                .filter(Boolean),
            },
          })
        }
      />
    </Panel>
  );
}

function ThemeSection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const { setTheme } = useTheme();
  return (
    <Panel title="Theme" eyebrow="Appearance">
      <Segmented
        options={[
          ["dark", "Dark"],
          ["light", "Light"],
          ["system", "System"],
        ]}
        value={data.theme}
        onChange={(theme) => {
          setTheme(theme as "dark" | "light" | "system");
          onSave({ theme });
        }}
      />
      <p className="mt-4 text-sm text-white/45">
        Dark remains Kairos default. System follows your OS while preserving your preference.
      </p>
      <SaveButton disabled={disabled} hidden />
    </Panel>
  );
}

function LearningSection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [learningMode, setLearningMode] = useState(data.learningMode);
  return (
    <Panel title="Learning mode" eyebrow="Mission behavior">
      <div className="grid gap-3 md:grid-cols-3">
        {[
          {
            value: "ai_mentor",
            title: "AI Mentor",
            body: "Kairos actively recommends revision and challenges.",
          },
          {
            value: "hybrid",
            title: "Hybrid",
            body: "Balanced guidance with fewer pushes.",
          },
          {
            value: "self_directed",
            title: "Self Directed",
            body: "Kairos tracks proof but stops steering aggressively.",
          },
        ].map((mode) => (
          <button
            className={cn(
              "rounded-2xl border p-4 text-left transition",
              learningMode === mode.value
                ? "border-ai/35 bg-ai/15"
                : "border-white/10 bg-white/[0.03] hover:border-white/20",
            )}
            key={mode.value}
            onClick={() => setLearningMode(mode.value as SettingsView["learningMode"])}
            type="button"
          >
            <p className="font-semibold">{mode.title}</p>
            <p className="mt-2 text-sm leading-6 text-white/45">{mode.body}</p>
          </button>
        ))}
      </div>
      <SaveButton disabled={disabled} onClick={() => onSave({ learningMode })} />
    </Panel>
  );
}

function AISection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [aiProvider, setAiProvider] = useState(data.aiProvider);
  return (
    <Panel title="AI provider" eyebrow="Routing preference">
      <Segmented
        options={[
          ["auto", "Auto"],
          ["qwen", "Qwen"],
          ["deepseek", "DeepSeek"],
          ["kimi", "Kimi"],
          ["gemini", "Gemini"],
          ["ollama", "Ollama"],
        ]}
        value={aiProvider}
        onChange={(value) => setAiProvider(value as SettingsView["aiProvider"])}
      />
      <p className="mt-4 text-sm text-white/45">
        Auto keeps Kairos routing by task type. Manual providers are preferences, not a hard lock.
      </p>
      <SaveButton disabled={disabled} onClick={() => onSave({ aiProvider })} />
    </Panel>
  );
}

function NotificationsSection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [settings, setSettings] = useState(data.notifications);
  return (
    <Panel title="Notifications" eyebrow="Meaningful nudges">
      <ToggleList
        values={settings}
        onChange={(key, value) => setSettings((current) => ({ ...current, [key]: value }))}
      />
      <SaveButton disabled={disabled} onClick={() => onSave({ notifications: settings })} />
    </Panel>
  );
}

function PrivacySection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [settings, setSettings] = useState(data.privacy);
  return (
    <Panel title="Privacy" eyebrow="Data visibility">
      <ToggleList
        values={settings}
        onChange={(key, value) => setSettings((current) => ({ ...current, [key]: value }))}
      />
      <SaveButton disabled={disabled} onClick={() => onSave({ privacy: settings })} />
    </Panel>
  );
}

function SecuritySection({
  data,
  disabled,
  onSave,
}: {
  data: SettingsView;
  disabled: boolean;
  onSave: (payload: unknown) => void;
}) {
  const [securityEmailsEnabled, setSecurityEmailsEnabled] = useState(
    data.security.securityEmailsEnabled,
  );
  const [autoLogoutMinutes, setAutoLogoutMinutes] = useState(data.security.autoLogoutMinutes);
  return (
    <Panel title="Security" eyebrow="Session safety">
      <label className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
        <span>
          <span className="block text-sm font-semibold">Security emails</span>
          <span className="text-xs text-white/45">Notify me about account security events.</span>
        </span>
        <input
          checked={securityEmailsEnabled}
          onChange={(event) => setSecurityEmailsEnabled(event.target.checked)}
          type="checkbox"
        />
      </label>
      <Field className="mt-4" label="Auto logout minutes">
        <Input
          max={1440}
          min={15}
          type="number"
          value={autoLogoutMinutes}
          onChange={(event) => setAutoLogoutMinutes(Number(event.target.value))}
        />
      </Field>
      <SaveButton
        disabled={disabled}
        onClick={() => onSave({ security: { securityEmailsEnabled, autoLogoutMinutes } })}
      />
    </Panel>
  );
}

function AccountSection({ data }: { data: SettingsView }) {
  return (
    <Panel title="Account" eyebrow="Ownership">
      <div className="space-y-3 text-sm text-white/55">
        <p>Email: {data.profile.email || "No email connected"}</p>
        <p>Role: {data.profile.role}</p>
        <p>
          Account deletion:{" "}
          {data.account.accountDeletionRequestedAt
            ? new Date(data.account.accountDeletionRequestedAt).toLocaleString()
            : "Not requested"}
        </p>
      </div>
    </Panel>
  );
}

function ToggleList<T extends Record<string, boolean>>({
  onChange,
  values,
}: {
  values: T;
  onChange: (key: keyof T, value: boolean) => void;
}) {
  return (
    <div className="space-y-3">
      {Object.entries(values).map(([key, value]) => (
        <label
          className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          key={key}
        >
          <span>
            <span className="block text-sm font-semibold">{labelize(key)}</span>
            <span className="text-xs text-white/45">Persisted preference</span>
          </span>
          <input
            checked={Boolean(value)}
            onChange={(event) => onChange(key as keyof T, event.target.checked)}
            type="checkbox"
          />
        </label>
      ))}
    </div>
  );
}

function Segmented({
  onChange,
  options,
  value,
}: {
  value: string;
  options: Array<[string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-2">
      {options.map(([optionValue, label]) => (
        <button
          className={cn(
            "rounded-xl px-4 py-2 text-sm font-semibold transition",
            value === optionValue
              ? "bg-ai text-white"
              : "text-white/45 hover:bg-white/[0.04] hover:text-white",
          )}
          key={optionValue}
          onClick={() => onChange(optionValue)}
          type="button"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Field({
  children,
  className,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-2 block text-xs font-bold uppercase tracking-[0.16em] text-white/35">
        {label}
      </span>
      {children}
    </label>
  );
}

function Panel({
  children,
  eyebrow,
  title,
}: {
  children: React.ReactNode;
  eyebrow: string;
  title: string;
}) {
  return (
    <section className="learnos-card p-5 text-foreground">
      <p className="text-[10px] uppercase tracking-[0.22em] text-ai">{eyebrow}</p>
      <h2 className="mt-2 text-2xl font-semibold">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function SaveButton({
  disabled,
  hidden,
  onClick,
}: {
  disabled: boolean;
  hidden?: boolean;
  onClick?: () => void;
}) {
  if (hidden) return null;
  return (
    <Button className="mt-5" disabled={disabled} onClick={onClick} variant="ai">
      <Save className="size-4" />
      Save changes
    </Button>
  );
}

function labelize(value: string) {
  return value
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (first) => first.toUpperCase());
}
