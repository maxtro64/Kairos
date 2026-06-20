import type { NotificationType } from "@/generated/prisma/client";

import { sendNotificationEmail } from "@/features/notifications/email";
import { prisma } from "@/lib/prisma";

function startOfDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeek(date: Date) {
  const day = date.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return startOfDay(addDays(date, diff));
}

type NotificationDraft = {
  type: NotificationType;
  title: string;
  body: string;
  actionHref?: string;
  dedupeKey: string;
  scheduledFor?: Date;
};

async function upsertNotification(userId: string, draft: NotificationDraft) {
  return prisma.notification.upsert({
    where: { userId_dedupeKey: { userId, dedupeKey: draft.dedupeKey } },
    create: {
      userId,
      type: draft.type,
      title: draft.title,
      body: draft.body,
      actionHref: draft.actionHref,
      dedupeKey: draft.dedupeKey,
      scheduledFor: draft.scheduledFor ?? new Date(),
    },
    update: {
      title: draft.title,
      body: draft.body,
      actionHref: draft.actionHref,
      scheduledFor: draft.scheduledFor ?? new Date(),
    },
  });
}

export async function generateSmartNotifications(userId: string) {
  const now = new Date();
  const today = startOfDay(now);
  const tomorrow = addDays(today, 1);
  const weekStart = startOfWeek(now);
  const weekEnd = addDays(weekStart, 7);

  const [
    dueFlashcards,
    readyChallenges,
    milestones,
    latestSession,
    weeklySessions,
    weeklySnapshots,
    dueConcepts,
    verificationRecords,
    unresolvedDoubts,
  ] = await Promise.all([
    prisma.flashcard.findMany({
      where: { userId, nextReviewAt: { lte: now } },
      orderBy: { nextReviewAt: "asc" },
      take: 5,
      include: { subtask: true },
    }),
    prisma.challenge.findMany({
      where: { userId, status: "generated" },
      orderBy: { createdAt: "asc" },
      take: 5,
      include: { subtask: true },
    }),
    prisma.milestone.findMany({
      where: { userId, dueDate: { gte: today, lt: addDays(today, 4) } },
      orderBy: { dueDate: "asc" },
      take: 5,
      include: { goal: true },
    }),
    prisma.focusSession.findFirst({
      where: { userId, status: "completed" },
      orderBy: { startedAt: "desc" },
    }),
    prisma.focusSession.findMany({
      where: { userId, status: "completed", startedAt: { gte: weekStart, lt: weekEnd } },
      include: { subtask: true },
    }),
    prisma.understandingSnapshot.findMany({
      where: { userId, createdAt: { gte: weekStart, lt: weekEnd } },
      orderBy: { delta: "desc" },
      take: 3,
      include: { subtask: true },
    }),
    prisma.conceptMastery.findMany({
      where: { userId, nextRevisionAt: { lte: now } },
      orderBy: { nextRevisionAt: "asc" },
      take: 5,
      include: { concept: true },
    }),
    prisma.masteryRecord.findMany({
      where: { userId, nextVerificationAt: { lte: now } },
      orderBy: { nextVerificationAt: "asc" },
      take: 5,
      include: { subtask: true },
    }),
    prisma.doubt.findMany({
      where: { userId, status: "open" },
      orderBy: { updatedAt: "asc" },
      take: 5,
      include: { subtask: true },
    }),
  ]);

  const drafts: NotificationDraft[] = [];

  if (dueFlashcards.length) {
    drafts.push({
      type: "revision_due",
      title: `${dueFlashcards.length} revision${dueFlashcards.length === 1 ? "" : "s"} due`,
      body: `Start with ${dueFlashcards[0].subtask.title}. Keep it short and active.`,
      actionHref: "/flashcards",
      dedupeKey: `revision_due:${today.toISOString().slice(0, 10)}`,
    });
  }

  if (readyChallenges.length) {
    drafts.push({
      type: "challenge_ready",
      title: "Challenge ready",
      body: `${readyChallenges[0].subtask.title} is ready for proof, not passive review.`,
      actionHref: "/challenges",
      dedupeKey: `challenge_ready:${readyChallenges[0].id}`,
    });
  }

  if (dueConcepts.length) {
    const weakest = [...dueConcepts].sort(
      (a, b) => a.confidenceScore - b.confidenceScore,
    )[0];
    drafts.push({
      type: weakest.confidenceScore < 55 ? "confidence_dropped" : "weak_area_resurfaced",
      title:
        weakest.confidenceScore < 55
          ? `Confidence dropped in ${weakest.concept.label}`
          : `${weakest.concept.label} resurfaced`,
      body:
        weakest.confidenceScore < 55
          ? `Confidence is at ${weakest.confidenceScore}. Do one focused revision before challenging it.`
          : "This concept is ready for a short active recall pass.",
      actionHref: "/revision",
      dedupeKey: `concept_mastery:${weakest.conceptId}:${today.toISOString().slice(0, 10)}`,
    });
  }

  if (verificationRecords.length) {
    drafts.push({
      type: "retention_check_ready",
      title: "Retention check ready",
      body: `${verificationRecords[0].subtask.title} needs delayed proof before the next belt really counts.`,
      actionHref: "/challenges",
      dedupeKey: `mastery_verification:${verificationRecords[0].id}:${today.toISOString().slice(0, 10)}`,
    });
  }

  if (unresolvedDoubts.length) {
    drafts.push({
      type: "weak_area_resurfaced",
      title: "Unresolved doubt needs attention",
      body: `${unresolvedDoubts[0].title} is still open in ${unresolvedDoubts[0].subtask.title}. Turn it into revision or a challenge.`,
      actionHref: "/notes",
      dedupeKey: `unresolved_doubt:${unresolvedDoubts[0].id}:${today.toISOString().slice(0, 10)}`,
    });
  }

  for (const milestone of milestones) {
    const daysLeft = Math.max(
      0,
      Math.ceil((milestone.dueDate.getTime() - today.getTime()) / 86400000),
    );
    drafts.push({
      type: "milestone_approaching",
      title: daysLeft <= 1 ? "Milestone is close" : "Milestone approaching",
      body: `${milestone.title} is ${daysLeft <= 1 ? "due soon" : `in ${daysLeft} days`}. Plan one focused block.`,
      actionHref: "/planning",
      dedupeKey: `milestone:${milestone.id}:${today.toISOString().slice(0, 10)}`,
      scheduledFor: milestone.dueDate < tomorrow ? now : today,
    });
  }

  const inactive =
    !latestSession || latestSession.startedAt.getTime() < addDays(today, -2).getTime();
  if (inactive) {
    drafts.push({
      type: "inactive_2_days",
      title: "Tiny comeback session?",
      body: "Two quiet days is enough signal. Do one 10-minute subtask to keep context alive.",
      actionHref: "/focus",
      dedupeKey: `inactive_2_days:${today.toISOString().slice(0, 10)}`,
    });
  }

  const completedTodayMinutes = weeklySessions
    .filter((session) => session.startedAt >= today && session.startedAt < tomorrow)
    .reduce((sum, session) => sum + Math.round(session.durationSeconds / 60), 0);
  if (completedTodayMinutes === 0 && !inactive) {
    drafts.push({
      type: "revision_due",
      title: "Today's mission is waiting",
      body: "Do one focused study block, one revision, or one challenge. Keep the loop alive.",
      actionHref: "/dashboard",
      dedupeKey: `mission_reminder:${today.toISOString().slice(0, 10)}`,
    });
  }

  if (weeklySessions.length || weeklySnapshots.length) {
    const minutes = weeklySessions.reduce(
      (sum, session) => sum + Math.round(session.durationSeconds / 60),
      0,
    );
    const bestDelta = weeklySnapshots[0];
    drafts.push({
      type: "weekly_learning_summary",
      title: "Weekly learning summary",
      body: bestDelta
        ? `${minutes} minutes studied. Biggest lift: ${bestDelta.subtask.title} improved by ${bestDelta.delta}.`
        : `${minutes} minutes studied this week. Review the pattern before planning tomorrow.`,
      actionHref: "/journal",
      dedupeKey: `weekly_summary:${weekStart.toISOString().slice(0, 10)}`,
      scheduledFor: weekEnd,
    });
  }

  const notifications = await Promise.all(
    drafts.map((draft) => upsertNotification(userId, draft)),
  );

  return notifications;
}

export async function getNotificationCenter(userId: string) {
  await generateSmartNotifications(userId);
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: [{ readAt: "asc" }, { createdAt: "desc" }],
    take: 60,
  });
  const unreadCount = notifications.filter((notification) => !notification.readAt).length;

  return { notifications, unreadCount };
}

export async function setNotificationRead(
  userId: string,
  notificationId: string,
  read: boolean,
) {
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId },
  });
  if (!notification) throw new Error("Notification not found");

  return prisma.notification.update({
    where: { id: notificationId },
    data: { readAt: read ? new Date() : null },
  });
}

export async function markAllNotificationsRead(userId: string) {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: new Date() },
  });
  return getNotificationCenter(userId);
}

export async function sendWeeklyDigest(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  const center = await getNotificationCenter(userId);
  const summary = center.notifications
    .filter((notification) => !notification.readAt)
    .slice(0, 5)
    .map((notification) => `- ${notification.title}: ${notification.body}`)
    .join("\n");

  const result = await sendNotificationEmail({
    to: user?.email,
    subject: "Kairos weekly learning summary",
    body: summary || "No urgent learning actions this week. Nice and quiet.",
  });

  if (result.sent) {
    await prisma.notification.updateMany({
      where: { userId, type: "weekly_learning_summary", emailedAt: null },
      data: { emailedAt: new Date() },
    });
  }

  return result;
}

export type NotificationCenter = Awaited<ReturnType<typeof getNotificationCenter>>;
