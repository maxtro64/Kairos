"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  Bell,
  CalendarClock,
  CheckCheck,
  Gauge,
  Mail,
  RefreshCcw,
  ShieldCheck,
  Sparkles,
  Swords,
  TrendingDown,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { NotificationCenter as NotificationCenterData } from "@/features/notifications/service";

type NotificationItem = NotificationCenterData["notifications"][number];
type SerializedNotificationItem = Omit<
  NotificationItem,
  "createdAt" | "updatedAt" | "readAt" | "emailedAt" | "scheduledFor"
> & {
  createdAt: Date | string;
  updatedAt: Date | string;
  readAt: Date | string | null;
  emailedAt: Date | string | null;
  scheduledFor: Date | string;
};
type SerializedNotificationCenterData = Omit<NotificationCenterData, "notifications"> & {
  notifications: SerializedNotificationItem[];
};

const typeMeta = {
  revision_due: { label: "Revision due", icon: RefreshCcw },
  challenge_ready: { label: "Challenge ready", icon: Swords },
  milestone_approaching: { label: "Milestone", icon: CalendarClock },
  inactive_2_days: { label: "Comeback", icon: Bell },
  weekly_learning_summary: { label: "Weekly summary", icon: Sparkles },
  confidence_dropped: { label: "Confidence dropped", icon: TrendingDown },
  retention_check_ready: { label: "Retention check", icon: RefreshCcw },
  mastery_verification_ready: { label: "Mastery verification", icon: ShieldCheck },
  weak_area_resurfaced: { label: "Weak area", icon: Gauge },
};

async function api(path: string, init?: RequestInit) {
  const response = await fetch(path, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const bodyText = await response.text().catch(() => "");
    try {
      const body = JSON.parse(bodyText) as { error?: string } | null;
      throw new Error(body?.error ?? `Request failed: ${response.status}`);
    } catch {
      throw new Error(bodyText || `Request failed: ${response.status}`);
    }
  }

  const text = await response.text().catch(() => "");
  try {
    return JSON.parse(text);
  } catch {
    return text as unknown as Record<string, unknown>;
  }
}

export function NotificationCenter({ data }: { data: SerializedNotificationCenterData }) {
  const [notifications, setNotifications] = useState(data.notifications);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  function run(operation: () => Promise<void>) {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      try {
        await operation();
      } catch (caught) {
        setError(caught instanceof Error ? caught.message : "Something went wrong");
      }
    });
  }

  function setRead(notificationId: string, read: boolean) {
    run(async () => {
      // optimistic update
      const prev = notifications;
      setNotifications((current) =>
        current.map((item) => (item.id === notificationId ? { ...item, readAt: read ? new Date().toISOString() : null } : item)),
      );
      try {
        const response = (await api(`/api/notifications/${notificationId}/read`, {
          method: "PATCH",
          body: JSON.stringify({ read }),
      })) as { notification: SerializedNotificationItem };
        setNotifications((current) => current.map((item) => (item.id === notificationId ? response.notification : item)));
      } catch (err) {
        setNotifications(prev);
        throw err;
      }
    });
  }

  function markAllRead() {
    run(async () => {
      // optimistic: mark all locally first
      const prev = notifications;
      setNotifications((current) => current.map((n) => ({ ...n, readAt: new Date().toISOString() })));
      try {
        const response = (await api("/api/notifications/read-all", {
          method: "PATCH",
      })) as SerializedNotificationCenterData;
        setNotifications(response.notifications);
      } catch (err) {
        setNotifications(prev);
        throw err;
      }
    });
  }

  function refreshSmartRules() {
    run(async () => {
      const response = (await api("/api/notifications")) as SerializedNotificationCenterData;
      setNotifications(response.notifications);
      setMessage("Smart reminders refreshed.");
    });
  }

  function sendDigest() {
    run(async () => {
      const response = (await api("/api/notifications/weekly-digest", {
        method: "POST",
      })) as { sent: boolean; reason?: string };
      setMessage(
        response.sent
          ? "Weekly digest sent."
          : (response.reason ?? "Email provider is not configured yet."),
      );
    });
  }

  return (
    <div className="space-y-5">
      <section className="rounded-[var(--radius)] border border-border bg-background-secondary p-5">
        <p className="text-sm uppercase tracking-[0.24em] text-ai">
          Notifications
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Only meaningful nudges.
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Kairos notifies when there is a useful action: revise, prove mastery, plan
          around a deadline, recover context, or review the week.
        </p>
      </section>

      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      {message ? <p className="text-sm text-focus">{message}</p> : null}

      <div className="grid gap-4 md:grid-cols-3">
        <Metric label="Unread" value={String(unreadCount)} />
        <Metric label="Total" value={String(notifications.length)} />
        <Metric label="Email" value="Ready" />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button disabled={isPending} onClick={refreshSmartRules} type="button">
          <RefreshCcw className="size-4" />
          Refresh smart rules
        </Button>
        <Button
          disabled={isPending || unreadCount === 0}
          onClick={markAllRead}
          type="button"
          variant="secondary"
        >
          <CheckCheck className="size-4" />
          Mark all read
        </Button>
        <Button
          disabled={isPending}
          onClick={sendDigest}
          type="button"
          variant="secondary"
        >
          <Mail className="size-4" />
          Send weekly digest
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notification center</CardTitle>
          <CardDescription>
            Read items stay visible so students can retrace why Kairos nudged them.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No notifications yet. Kairos will stay quiet until an action matters.
            </p>
          ) : (
            notifications.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                onToggleRead={setRead}
              />
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">{label}</CardTitle>
        <CardDescription className="text-2xl font-semibold text-foreground">
          {value}
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function NotificationRow({
  notification,
  onToggleRead,
}: {
  notification: SerializedNotificationItem;
  onToggleRead: (notificationId: string, read: boolean) => void;
}) {
  const meta = typeMeta[notification.type];
  const Icon = meta.icon;
  const isRead = Boolean(notification.readAt);

  return (
    <div className="rounded-[var(--radius)] border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius)] border border-border bg-background-secondary">
            <Icon className="size-4 text-ai" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium text-foreground">{notification.title}</p>
              <span className="rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                {meta.label}
              </span>
              {!isRead ? (
                <span className="rounded-full bg-ai px-2 py-0.5 text-[11px] text-foreground">
                  New
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">{notification.body}</p>
            <p className="mt-2 text-xs text-subtle-foreground">
              {new Date(notification.createdAt).toLocaleString()}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {notification.actionHref ? (
            <Button asChild size="sm" variant="secondary">
              <Link href={notification.actionHref}>Open</Link>
            </Button>
          ) : null}
          <Button
            onClick={() => onToggleRead(notification.id, !isRead)}
            size="sm"
            type="button"
            variant="ghost"
          >
            {isRead ? "Unread" : "Read"}
          </Button>
        </div>
      </div>
    </div>
  );
}
