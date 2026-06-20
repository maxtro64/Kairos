import type { BadgeCategory, BadgeState } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type BadgeSignal = {
  completedFocusSessions: number;
  focusMinutes: number;
  passedChallenges: number;
  highScoreChallenges: number;
  completedRevisions: number;
  resolvedDoubts: number;
  masteredSubtasks: number;
  strongConcepts: number;
  blackBelts: number;
  currentStreak: number;
  earlyMorningSessions: number;
  nightFocusMinutes: number;
};

type BadgeDefinition = {
  key: string;
  title: string;
  description: string;
  category: BadgeCategory;
  targetValue: number;
  requirementText: string;
  value: (signal: BadgeSignal) => number;
};

export type AchievementBadgeView = {
  id: string;
  badgeKey: string;
  title: string;
  description: string;
  category: BadgeCategory;
  state: BadgeState;
  currentValue: number;
  targetValue: number;
  progress: number;
  requirementText: string;
  unlockedAt: Date | null;
};

export const badgeCatalog: BadgeDefinition[] = [
  {
    key: "first_focus",
    title: "First Deep Work",
    description: "Complete your first focused study session.",
    category: "focus",
    targetValue: 1,
    requirementText: "Complete 1 focus session",
    value: (signal) => signal.completedFocusSessions,
  },
  {
    key: "focus_10_hours",
    title: "Focus Builder",
    description: "Invest ten real hours into active learning.",
    category: "focus",
    targetValue: 600,
    requirementText: "Complete 10 focus hours",
    value: (signal) => signal.focusMinutes,
  },
  {
    key: "focus_25_sessions",
    title: "Study Rhythm",
    description: "Build a repeatable study habit through completed sessions.",
    category: "focus",
    targetValue: 25,
    requirementText: "Complete 25 focus sessions",
    value: (signal) => signal.completedFocusSessions,
  },
  {
    key: "three_day_streak",
    title: "Three Day Spark",
    description: "Return to focused study for three consecutive days.",
    category: "consistency",
    targetValue: 3,
    requirementText: "Maintain a 3 day study streak",
    value: (signal) => signal.currentStreak,
  },
  {
    key: "seven_day_streak",
    title: "Weekly Pulse",
    description: "Keep your learning loop alive for a full week.",
    category: "consistency",
    targetValue: 7,
    requirementText: "Maintain a 7 day study streak",
    value: (signal) => signal.currentStreak,
  },
  {
    key: "first_challenge",
    title: "Arena Initiate",
    description: "Prove understanding by passing your first challenge.",
    category: "challenges",
    targetValue: 1,
    requirementText: "Pass 1 challenge",
    value: (signal) => signal.passedChallenges,
  },
  {
    key: "challenge_10",
    title: "Proof Streak",
    description: "Pass ten challenge attempts with evidence.",
    category: "challenges",
    targetValue: 10,
    requirementText: "Pass 10 challenges",
    value: (signal) => signal.passedChallenges,
  },
  {
    key: "high_score_5",
    title: "Clean Reasoning",
    description: "Earn five strong challenge evaluations.",
    category: "challenges",
    targetValue: 5,
    requirementText: "Score 90+ on 5 challenges",
    value: (signal) => signal.highScoreChallenges,
  },
  {
    key: "first_revision",
    title: "Revision Loop",
    description: "Complete your first AI-guided revision session.",
    category: "revision",
    targetValue: 1,
    requirementText: "Complete 1 revision",
    value: (signal) => signal.completedRevisions,
  },
  {
    key: "revision_15",
    title: "Memory Keeper",
    description: "Complete fifteen revisions before weak areas pile up.",
    category: "revision",
    targetValue: 15,
    requirementText: "Complete 15 revisions",
    value: (signal) => signal.completedRevisions,
  },
  {
    key: "doubt_crusher",
    title: "Doubt Crusher",
    description: "Resolve doubts instead of letting them quietly haunt a topic.",
    category: "revision",
    targetValue: 5,
    requirementText: "Resolve 5 doubts",
    value: (signal) => signal.resolvedDoubts,
  },
  {
    key: "first_mastery",
    title: "Concept Claimed",
    description: "Master your first learning unit through evidence.",
    category: "concepts",
    targetValue: 1,
    requirementText: "Master 1 subtask",
    value: (signal) => signal.masteredSubtasks,
  },
  {
    key: "strong_concepts_10",
    title: "Knowledge Web",
    description: "Raise ten concepts into strong understanding.",
    category: "concepts",
    targetValue: 10,
    requirementText: "Reach 80+ understanding on 10 concepts",
    value: (signal) => signal.strongConcepts,
  },
  {
    key: "black_belt",
    title: "Black Belt Proof",
    description: "Reach black belt through delayed verification and evidence diversity.",
    category: "concepts",
    targetValue: 1,
    requirementText: "Earn 1 black belt",
    value: (signal) => signal.blackBelts,
  },
  {
    key: "early_bird",
    title: "Early Bird",
    description: "Start focused study before the day gets loud.",
    category: "special",
    targetValue: 1,
    requirementText: "Complete 1 focus session before 6 AM",
    value: (signal) => signal.earlyMorningSessions,
  },
  {
    key: "night_owl",
    title: "Night Owl",
    description: "Study for two focused hours after midnight.",
    category: "special",
    targetValue: 120,
    requirementText: "Complete 2 focus hours after midnight",
    value: (signal) => signal.nightFocusMinutes,
  },
];

function clampProgress(currentValue: number, targetValue: number) {
  if (targetValue <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((currentValue / targetValue) * 100)));
}

function badgeState(currentValue: number, targetValue: number): BadgeState {
  if (currentValue >= targetValue) return "unlocked";
  if (currentValue > 0) return "in_progress";
  return "locked";
}

function startOfLocalDay(date: Date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function dateKey(date: Date) {
  return startOfLocalDay(date).toISOString().slice(0, 10);
}

function calculateCurrentStreak(sessionDates: Date[]) {
  const days = new Set(sessionDates.map(dateKey));
  let cursor = startOfLocalDay(new Date());
  let streak = 0;

  while (days.has(dateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }

  return streak;
}

async function getBadgeSignals(userId: string): Promise<BadgeSignal> {
  const [
    focusSessions,
    challengeAttempts,
    revisionSessions,
    resolvedDoubts,
    masteredSubtasks,
    conceptMasteries,
    blackBelts,
  ] = await Promise.all([
    prisma.focusSession.findMany({
      where: { userId, status: "completed" },
      select: { startedAt: true, durationSeconds: true },
      orderBy: { startedAt: "desc" },
      take: 500,
    }),
    prisma.challengeAttempt.findMany({
      where: { userId },
      select: { passed: true, score: true },
      orderBy: { createdAt: "desc" },
      take: 500,
    }),
    prisma.aIRevisionSession.findMany({
      where: { userId, completedAt: { not: null } },
      select: { id: true },
      take: 500,
    }),
    prisma.doubt.count({ where: { userId, status: "resolved" } }),
    prisma.masteryRecord.count({
      where: { userId, OR: [{ belt: { not: "white" } }, { understandingScore: { gte: 80 } }] },
    }),
    prisma.conceptMastery.count({ where: { userId, understandingScore: { gte: 80 } } }),
    prisma.masteryRecord.count({ where: { userId, belt: "black" } }),
  ]);

  const passedChallenges = challengeAttempts.filter((attempt) => attempt.passed).length;
  const highScoreChallenges = challengeAttempts.filter(
    (attempt) => attempt.passed && attempt.score >= 90,
  ).length;
  const focusMinutes = Math.round(
    focusSessions.reduce((sum, session) => sum + session.durationSeconds, 0) / 60,
  );
  const earlyMorningSessions = focusSessions.filter(
    (session) => session.startedAt.getHours() < 6,
  ).length;
  const nightFocusMinutes = Math.round(
    focusSessions
      .filter((session) => session.startedAt.getHours() < 4)
      .reduce((sum, session) => sum + session.durationSeconds, 0) / 60,
  );

  return {
    completedFocusSessions: focusSessions.length,
    focusMinutes,
    passedChallenges,
    highScoreChallenges,
    completedRevisions: revisionSessions.length,
    resolvedDoubts,
    masteredSubtasks,
    strongConcepts: conceptMasteries,
    blackBelts,
    currentStreak: calculateCurrentStreak(focusSessions.map((session) => session.startedAt)),
    earlyMorningSessions,
    nightFocusMinutes,
  };
}

export async function recalculateAchievements(userId: string) {
  const signal = await getBadgeSignals(userId);
  const existingBadges = await prisma.achievementBadge.findMany({ where: { userId } });
  const existingByKey = new Map(existingBadges.map((badge) => [badge.badgeKey, badge]));
  const now = new Date();

  const badges = await Promise.all(
    badgeCatalog.map((definition) => {
      const currentValue = Math.min(definition.value(signal), definition.targetValue);
      const state = badgeState(currentValue, definition.targetValue);
      const progress = clampProgress(currentValue, definition.targetValue);
      const existing = existingByKey.get(definition.key);
      const unlockedAt =
        state === "unlocked" ? (existing?.unlockedAt ?? now) : existing?.unlockedAt ?? null;

      return prisma.achievementBadge.upsert({
        where: { userId_badgeKey: { userId, badgeKey: definition.key } },
        create: {
          userId,
          badgeKey: definition.key,
          title: definition.title,
          description: definition.description,
          category: definition.category,
          state,
          currentValue,
          targetValue: definition.targetValue,
          progress,
          requirementText: definition.requirementText,
          unlockedAt,
        },
        update: {
          title: definition.title,
          description: definition.description,
          category: definition.category,
          state,
          currentValue,
          targetValue: definition.targetValue,
          progress,
          requirementText: definition.requirementText,
          unlockedAt,
        },
      });
    }),
  );

  return sortBadges(badges);
}

export async function getAchievements(userId: string) {
  const count = await prisma.achievementBadge.count({ where: { userId } });
  if (count < badgeCatalog.length) {
    return recalculateAchievements(userId);
  }

  return sortBadges(await prisma.achievementBadge.findMany({ where: { userId } }));
}

function sortBadges<T extends AchievementBadgeView>(badges: T[]) {
  const categoryOrder: BadgeCategory[] = [
    "consistency",
    "focus",
    "challenges",
    "revision",
    "concepts",
    "special",
  ];
  const stateOrder: BadgeState[] = ["unlocked", "in_progress", "locked"];

  return [...badges].sort((a, b) => {
    const categoryDelta = categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category);
    if (categoryDelta !== 0) return categoryDelta;
    const stateDelta = stateOrder.indexOf(a.state) - stateOrder.indexOf(b.state);
    if (stateDelta !== 0) return stateDelta;
    return b.progress - a.progress;
  });
}
