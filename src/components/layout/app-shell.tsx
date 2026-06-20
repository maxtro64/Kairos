"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import {
  LayoutDashboard,
  Target,
  GitFork,
  Clock,
  FileText,
  Brain,
  Swords,
  BarChart3,
  Trophy,
  Calendar,
  Bell,
  User,
  Settings as SettingsIcon,
  Sparkles,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Search,
  UserRound,
  Layers3,
  Library,
  NotebookPen,
} from "lucide-react";

import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { SidebarSummary } from "@/features/layout/sidebar-service";
import { cn } from "@/lib/utils";

const navSections = [
  {
    label: "Main",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/focus", label: "Focus", icon: Clock },
      { href: "/revision", label: "AI Revision", icon: Brain },
      { href: "/challenges", label: "Challenges", icon: Swords },
      { href: "/goals", label: "Roadmaps", icon: GitFork },
    ],
  },
  {
    label: "Learning",
    items: [
      { href: "/tasks", label: "Tasks", icon: Target },
      { href: "/notes", label: "Notes", icon: FileText },
      { href: "/flashcards", label: "Flashcards", icon: Layers3 },
      { href: "/analytics", label: "Analytics", icon: BarChart3 },
      { href: "/journal", label: "Journal", icon: NotebookPen },
    ],
  },
  {
    label: "Utilities",
    items: [
      { href: "/planning", label: "Calendar", icon: Calendar },
      { href: "/concepts", label: "Resources", icon: Library },
      { href: "/notifications", label: "Notifications", icon: Bell, badge: "notifications" },
      { href: "/settings", label: "Settings", icon: SettingsIcon },
    ],
  },
  {
    label: "Profile",
    items: [
      { href: "/profile", label: "Profile", icon: User },
      { href: "/achievements", label: "Achievements", icon: Trophy },
    ],
  },
];

const mobileNav = [
  { href: "/dashboard", label: "Home", icon: BarChart3 },
  { href: "/focus", label: "Focus", icon: Clock },
  { href: "/revision", label: "Revise", icon: Brain },
  { href: "/challenges", label: "Arena", icon: Swords },
  { href: "/settings", label: "More", icon: Menu },
];

const pageTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/focus": "Deep Focus",
  "/revision": "AI Revision",
  "/challenges": "Challenge Arena",
  "/goals": "Roadmaps",
  "/tasks": "Tasks",
  "/notes": "Notes",
  "/flashcards": "Flashcards",
  "/analytics": "Analytics",
  "/journal": "Journal",
  "/planning": "Calendar",
  "/concepts": "Resources",
  "/notifications": "Notifications",
  "/ai-chat": "AI Chat",
  "/profile": "Profile",
  "/achievements": "Achievements",
  "/settings": "Settings",
};

export function AppShell({
  children,
  summary,
}: {
  children: React.ReactNode;
  summary?: SidebarSummary | null;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pageTitle = useMemo(() => pageTitles[pathname] ?? "Kairos", [pathname]);

  return (
    <div className="min-h-screen overflow-x-clip bg-background text-foreground">
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-[-12rem] top-[-10rem] size-[34rem] rounded-full bg-ai/20 blur-[120px]" />
        <div className="absolute right-[-10rem] top-20 size-[28rem] rounded-full bg-revision/10 blur-[110px]" />
        <div className="absolute bottom-[-16rem] left-1/3 size-[36rem] rounded-full bg-focus/10 blur-[130px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.05),transparent_34rem)]" />
      </div>

      <button
        aria-label="Open navigation"
        className="fixed left-4 top-4 z-50 grid size-10 place-items-center rounded-2xl border border-border bg-card/80 text-foreground shadow-[var(--shadow-glow)] backdrop-blur-xl transition hover:bg-card-hover lg:hidden"
        onClick={() => setMobileOpen(true)}
        type="button"
      >
        <Menu className="size-5" />
      </button>

      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        pathname={pathname}
        summary={summary ?? null}
        setCollapsed={setCollapsed}
        setMobileOpen={setMobileOpen}
      />

      <div
        className={cn(
          "min-h-screen pb-24 transition-[padding] duration-300 lg:pb-0",
          collapsed ? "lg:pl-[112px]" : "lg:pl-[304px]",
        )}
      >
        <TopNavbar pageTitle={pageTitle} summary={summary ?? null} />
        <main className="mx-auto w-full max-w-[1500px] min-w-0 px-3 py-5 sm:px-5 lg:px-6 xl:px-8">
          {children}
        </main>
      </div>

      <MobileBottomNav pathname={pathname} />
    </div>
  );
}

function Sidebar({
  collapsed,
  mobileOpen,
  pathname,
  summary,
  setCollapsed,
  setMobileOpen,
}: {
  collapsed: boolean;
  mobileOpen: boolean;
  pathname: string;
  summary: SidebarSummary | null;
  setCollapsed: (value: boolean) => void;
  setMobileOpen: (value: boolean) => void;
}) {
  return (
    <>
      <div
        className={cn(
          "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm transition-opacity lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={() => setMobileOpen(false)}
      />
      <aside
        className={cn(
          "learnos-panel fixed z-50 flex h-[calc(100vh-32px)] flex-col transition-all duration-300",
          "left-4 top-4 w-[276px]",
          collapsed && "lg:w-[80px]",
          mobileOpen ? "translate-x-0" : "-translate-x-[calc(100%+2rem)] lg:translate-x-0",
        )}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-4">
          <Link className="flex min-w-0 items-center gap-3 rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ai/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background" href="/dashboard">
            <span className="grid size-9 shrink-0 place-items-center rounded-2xl bg-ai text-ai-foreground shadow-[0_0_28px_rgba(168,85,247,0.45)]">
              <Sparkles className="size-4" />
            </span>
            {!collapsed ? (
              <span className="min-w-0">
                <span className="block truncate text-base font-semibold tracking-tight text-foreground">
                  Kairos
                </span>
                <span className="block truncate text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Mastery OS
                </span>
              </span>
            ) : null}
          </Link>
          <button
            aria-label="Close navigation"
            className="grid size-10 place-items-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground lg:hidden"
            onClick={() => setMobileOpen(false)}
            type="button"
          >
            <X className="size-4" />
          </button>
          <button
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden size-8 place-items-center rounded-xl text-muted-foreground hover:bg-secondary hover:text-foreground lg:grid"
            onClick={() => setCollapsed(!collapsed)}
            type="button"
          >
            {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
          </button>
        </div>

        <nav className="learnos-scrollbar flex-1 space-y-4 overflow-y-auto px-3 py-4">
          {navSections.map((section) => (
            <div className="space-y-1.5" key={section.label}>
              {!collapsed ? (
                <p className="px-3 text-[9px] font-extrabold uppercase tracking-[0.22em] text-subtle-foreground">
                  {section.label}
                </p>
              ) : null}
              {section.items.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(item.href));
                const activeStyles = getActiveStyles(item.href);
                return (
                  <Link
                    className={cn(
                      "group relative flex h-10 items-center gap-3 overflow-hidden rounded-xl px-3 text-sm text-muted-foreground transition duration-200 hover:bg-secondary/70 hover:text-foreground",
                      collapsed && "justify-center px-0",
                      active && cn("border border-border bg-card-hover text-foreground", activeStyles.bg),
                    )}
                    aria-current={active ? "page" : undefined}
                    href={item.href}
                    key={item.label}
                    onClick={() => setMobileOpen(false)}
                    title={collapsed ? item.label : undefined}
                  >
                    {active ? (
                      <span className={cn("absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full", activeStyles.indicator)} />
                    ) : null}
                    <item.icon
                      className={cn(
                        "size-4 shrink-0 transition duration-200 group-hover:scale-105",
                        active ? activeStyles.text : "text-muted-foreground group-hover:text-foreground",
                      )}
                    />
                    {!collapsed ? (
                      <span className="flex-1 truncate font-semibold">{item.label}</span>
                    ) : null}
                    {!collapsed && item.badge === "notifications" && summary?.unreadNotifications ? (
                      <span className="rounded-full bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                        {summary.unreadNotifications}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="m-3 rounded-xl border border-border bg-card/60 p-3 shadow-inner">
          <div className={cn("flex items-center gap-3", collapsed && "justify-center")}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-ai to-revision text-xs font-black uppercase text-white shadow-[0_0_15px_rgba(168,85,247,0.35)]">
              {summary?.user.name?.[0] ?? <Sparkles className="size-4 text-white" />}
            </span>
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-foreground">
                  {summary?.user.name ?? "Kairos Learner"}
                </p>
                <div className="mt-0.5 text-[9px] text-muted-foreground font-semibold uppercase tracking-wider">
                  {summary?.currentBelt ?? "white"} belt / {summary?.focusMinutesToday ?? 0}m today
                </div>
              </div>
            ) : null}
          </div>
          {!collapsed && summary?.activeMission ? (
            <Link
              className="mt-3 block rounded-xl border border-ai/15 bg-ai/10 px-3 py-2 text-[10px] font-semibold text-muted-foreground transition hover:bg-ai/15 hover:text-foreground"
              href={summary.activeMission.href}
            >
              <span className="block truncate text-foreground">{summary.activeMission.title}</span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-ai"
                  style={{ width: `${summary.activeMission.progress}%` }}
                />
              </span>
            </Link>
          ) : null}
        </div>
      </aside>
    </>
  );
}

function TopNavbar({
  pageTitle,
  summary,
}: {
  pageTitle: string;
  summary: SidebarSummary | null;
}) {
  return (
    <header className="sticky top-0 z-40 px-4 pt-4 sm:px-6 lg:px-6">
      <div className="learnos-panel mx-auto flex min-h-16 max-w-[1500px] min-w-0 items-center gap-2 px-3 py-2 sm:gap-3 sm:px-4">
        <div className="min-w-0 flex-1 pl-11 lg:pl-0">
          <p className="hidden text-[9px] font-bold uppercase tracking-[0.24em] text-subtle-foreground min-[360px]:block">
            Learning Command Center
          </p>
          <h1 className="truncate text-sm font-extrabold leading-tight tracking-tight text-foreground min-[360px]:text-base sm:text-lg">
            {pageTitle}
          </h1>
        </div>

        <label className="learnos-field hidden h-10 w-[clamp(14rem,22vw,20rem)] items-center gap-2 px-3 text-muted-foreground md:flex">
          <Search className="size-4 text-muted-foreground" />
          <input
            aria-label="Global search"
            className="h-full flex-1 border-0 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground/60"
            placeholder="Search anything..."
            type="search"
          />
          <span className="rounded-md border border-border px-1.5 py-0.5 text-[9px] text-subtle-foreground font-bold uppercase tracking-wider">
            Ctrl K
          </span>
        </label>

        <IconButton className="max-[379px]:hidden" href="/ai-chat" label="AI quick access">
          <Sparkles className="size-4" />
        </IconButton>
        
        {/* Smart Notifications Bell Dropdown */}
        <div className="relative group">
          <IconButton href="/notifications" label="Notifications">
            <Bell className="size-4" />
            {summary?.unreadNotifications ? (
              <span className="absolute -right-1 -top-1 grid min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
                {summary.unreadNotifications}
              </span>
            ) : null}
          </IconButton>

          <div className="learnos-panel absolute right-0 top-full z-50 mt-2 w-[min(calc(100vw-2rem),20rem)] p-4 text-left opacity-0 scale-95 pointer-events-none transition-all duration-300 group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:scale-100 focus-within:pointer-events-auto">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-ai">Smart Reminders</span>
              <span className="text-[9px] text-revision font-bold bg-revision/10 px-1.5 py-0.5 rounded">
                {summary?.unreadNotifications ?? 0} New
              </span>
            </div>

            <div className="mt-3 space-y-3 max-h-[260px] overflow-y-auto">
              {summary?.latestNotifications?.length ? (
                summary.latestNotifications.map((notification) => (
                  <Link
                    className="block rounded-xl border border-border bg-card/60 px-3 py-2 text-xs transition hover:border-ai/25 hover:bg-ai/10"
                    href={notification.actionHref ?? "/notifications"}
                    key={notification.id}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="truncate font-extrabold text-foreground">
                        {notification.title}
                      </span>
                      <span className="shrink-0 text-[8px] font-mono uppercase text-subtle-foreground">
                        {notification.type.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-muted-foreground">
                      {notification.body}
                    </p>
                  </Link>
                ))
              ) : (
                <div className="rounded-xl border border-border bg-card/60 px-3 py-3 text-xs text-muted-foreground">
                  No urgent nudges. Kairos is quiet until an action matters.
                </div>
              )}
            </div>

            <Link
              className="mt-3 flex h-[40px] items-center justify-center rounded-xl border border-border bg-card/60 px-3 text-center text-[10px] font-bold text-ai transition hover:border-ai/25 hover:bg-ai/10"
              href="/notifications"
            >
              View All Notifications
            </Link>
          </div>
        </div>

        <ThemeToggle />
        <button
          aria-label="Profile"
          className="hidden size-10 place-items-center rounded-xl border border-border bg-card/60 text-muted-foreground transition hover:bg-card-hover hover:text-foreground sm:grid"
          type="button"
        >
          <UserRound className="size-4" />
        </button>
      </div>
    </header>
  );
}

function IconButton({
  children,
  className,
  href,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  href: string;
  label: string;
}) {
  return (
    <Link
      aria-label={label}
      className={cn(
        "relative grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card/60 text-muted-foreground transition hover:bg-card-hover hover:text-foreground",
        className,
      )}
      href={href}
    >
      {children}
    </Link>
  );
}

function MobileBottomNav({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="Mobile navigation" className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-border bg-background-secondary/90 p-2 shadow-[var(--shadow-glow)] backdrop-blur-2xl lg:hidden">
      <div className="grid grid-cols-5 gap-1">
        {mobileNav.map((item) => {
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const activeStyles = getActiveStyles(item.href);
          return (
            <Link
              className={cn(
                "flex min-w-0 flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-[10px] text-muted-foreground transition hover:bg-secondary hover:text-foreground",
                active && cn("bg-card-hover text-foreground", activeStyles.text),
              )}
              aria-current={active ? "page" : undefined}
              href={item.href}
              key={item.href}
            >
              <item.icon className={cn("size-4", active && activeStyles.text)} />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

// Active styling helper matrix
function getActiveStyles(href: string) {
  if (href.startsWith("/focus")) {
    return {
      text: "text-focus",
      bg: "border-focus/20 shadow-[0_0_15px_rgba(16,185,129,0.08)]",
      indicator: "bg-focus shadow-[0_0_10px_rgba(16,185,129,0.8)]"
    };
  }
  if (href.startsWith("/revision")) {
    return {
      text: "text-revision",
      bg: "border-revision/20 shadow-[0_0_15px_rgba(168,85,247,0.08)]",
      indicator: "bg-revision shadow-[0_0_10px_rgba(168,85,247,0.8)]"
    };
  }
  if (href.startsWith("/challenges")) {
    return {
      text: "text-challenge",
      bg: "border-challenge/20 shadow-[0_0_15px_rgba(249,115,22,0.08)]",
      indicator: "bg-challenge shadow-[0_0_10px_rgba(249,115,22,0.8)]"
    };
  }
  return {
    text: "text-ai",
    bg: "border-ai/20 shadow-[0_0_15px_rgba(168,85,247,0.08)]",
    indicator: "bg-ai shadow-[0_0_10px_rgba(168,85,247,0.8)]"
  };
}
