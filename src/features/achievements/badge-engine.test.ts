import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  focusSession: { findMany: vi.fn() },
  challengeAttempt: { findMany: vi.fn() },
  aIRevisionSession: { findMany: vi.fn() },
  doubt: { count: vi.fn() },
  masteryRecord: { count: vi.fn() },
  conceptMastery: { count: vi.fn() },
  achievementBadge: {
    count: vi.fn(),
    findMany: vi.fn(),
    upsert: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

describe("badge engine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.focusSession.findMany.mockResolvedValue([]);
    prismaMock.challengeAttempt.findMany.mockResolvedValue([]);
    prismaMock.aIRevisionSession.findMany.mockResolvedValue([]);
    prismaMock.doubt.count.mockResolvedValue(0);
    prismaMock.masteryRecord.count.mockResolvedValue(0);
    prismaMock.conceptMastery.count.mockResolvedValue(0);
    prismaMock.achievementBadge.findMany.mockResolvedValue([]);
    prismaMock.achievementBadge.upsert.mockImplementation(({ create }) =>
      Promise.resolve({ id: `badge-${create.badgeKey}`, ...create }),
    );
  });

  it("unlocks focus and challenge badges from real activity signals", async () => {
    const { recalculateAchievements } = await import("./badge-engine");
    prismaMock.focusSession.findMany.mockResolvedValue([
      { startedAt: new Date(), durationSeconds: 30 * 60 },
    ]);
    prismaMock.challengeAttempt.findMany.mockResolvedValue([
      { passed: true, score: 95 },
    ]);

    const badges = await recalculateAchievements("user-1");
    const firstFocus = badges.find((badge) => badge.badgeKey === "first_focus");
    const firstChallenge = badges.find((badge) => badge.badgeKey === "first_challenge");
    const focusTenHours = badges.find((badge) => badge.badgeKey === "focus_10_hours");

    expect(firstFocus).toMatchObject({ state: "unlocked", progress: 100 });
    expect(firstChallenge).toMatchObject({ state: "unlocked", progress: 100 });
    expect(focusTenHours).toMatchObject({
      state: "in_progress",
      currentValue: 30,
      targetValue: 600,
    });
  });

  it("keeps locked badges visible after recalculation", async () => {
    const { badgeCatalog, recalculateAchievements } = await import("./badge-engine");

    const badges = await recalculateAchievements("user-1");
    const nightOwl = badges.find((badge) => badge.badgeKey === "night_owl");

    expect(badges).toHaveLength(badgeCatalog.length);
    expect(nightOwl).toMatchObject({
      state: "locked",
      currentValue: 0,
      requirementText: "Complete 2 focus hours after midnight",
    });
  });
});
