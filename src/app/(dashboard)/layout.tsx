import { redirect } from "next/navigation";

import { auth } from "@/auth";
import { AppShell } from "@/components/layout/app-shell";
import { getSidebarSummary } from "@/features/layout/sidebar-service";
import { isAuthBypassEnabled } from "@/lib/auth-bypass";
import { getOptionalCurrentUserId } from "@/lib/current-user";
import { logger } from "@/lib/logger";
import { prisma } from "@/lib/prisma";
import { serializeForClient } from "@/lib/serialize";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (isAuthBypassEnabled()) {
    let sidebarSummary: Awaited<ReturnType<typeof getSidebarSummary>> | null = null;
    const userId = await getOptionalCurrentUserId("Dashboard layout");

    try {
      sidebarSummary = userId ? await getSidebarSummary(userId) : null;
    } catch (error) {
      logger.error("Dashboard layout sidebar summary failed", error);
    }

    return (
      <AppShell summary={serializeForClient(sidebarSummary)}>
        {children}
      </AppShell>
    );
  }

  const session = await auth();

  if (!session?.user.id) {
    redirect("/login");
  }

  const profile = await prisma.profile.findUnique({
    where: { userId: session.user.id },
    select: { onboardingCompleted: true },
  });

  if (!profile?.onboardingCompleted) {
    redirect("/onboarding");
  }

  const sidebarSummary = await getSidebarSummary(session.user.id);

  return <AppShell summary={serializeForClient(sidebarSummary)}>{children}</AppShell>;
}
