import { vi, describe, it, expect, beforeEach } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    doubt: {
      findMany: vi.fn(),
      groupBy: vi.fn(),
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    subtask: { findFirst: vi.fn(), update: vi.fn() },
    focusSession: { findFirst: vi.fn(), update: vi.fn() },
    $transaction: vi.fn(),
    aIRevisionSession: { create: vi.fn() },
  },
}));

vi.mock("@/features/challenges/service", () => ({ generateChallenge: vi.fn() }));

import { prisma } from "@/lib/prisma";
import {
  listDoubts,
  createDoubt,
  sendDoubtToRevision,
} from "./service";

type MockFn = ReturnType<typeof vi.fn>;

const asMock = (fn: unknown) => fn as MockFn;

describe("doubts service (mocked prisma)", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("listDoubts returns doubts and counts", async () => {
    asMock(prisma.doubt.findMany).mockResolvedValue([
      { id: "1", title: "Test", updatedAt: new Date(), subtask: { title: "S" } },
    ]);
    asMock(prisma.doubt.groupBy).mockResolvedValue([{ status: "open", _count: { _all: 1 } }]);

    const res = await listDoubts("user-1", { status: "open", take: 10, skip: 0 });
    expect(res.doubts).toHaveLength(1);
    expect(res.counts.open).toBe(1);
  });

  it("createDoubt validates and creates a doubt", async () => {
    asMock(prisma.subtask.findFirst).mockResolvedValue({ id: "sub-1" });
    asMock(prisma.focusSession.findFirst).mockResolvedValue(null);

    const created = { id: "d-1", title: "New doubt", subtask: { title: "S" }, updatedAt: new Date() };

    asMock(prisma.$transaction).mockImplementation(async (fn: (tx: {
      doubt: { create: MockFn };
      subtask: { update: MockFn };
      focusSession: { update: MockFn };
    }) => Promise<unknown>) => {
      const tx = {
        doubt: { create: vi.fn().mockResolvedValue(created) },
        subtask: { update: vi.fn().mockResolvedValue({ id: "sub-1" }) },
        focusSession: { update: vi.fn().mockResolvedValue({ id: "fs-1" }) },
      };
      return fn(tx);
    });

    const res = await createDoubt("user-1", {
      title: "Doubt?",
      description: "desc",
      subtaskId: "sub-1",
      conceptTags: ["tag1", "tag2"],
    });

    expect(res).toEqual(created);
  });

  it("sendDoubtToRevision creates revision session and updates doubt", async () => {
    asMock(prisma.doubt.findFirst).mockResolvedValue({ id: "d-1", title: "D", subtaskId: "sub-1", conceptTags: ["t"] });
    asMock(prisma.aIRevisionSession.create).mockResolvedValue({ id: "rev-1" });
    asMock(prisma.doubt.update).mockResolvedValue({ id: "d-1", revisionSessionId: "rev-1" });

    const result = await sendDoubtToRevision("user-1", "d-1");
    expect(result.revisionSession).toBeDefined();
    expect(result.doubt.revisionSessionId).toBe("rev-1");
  });
});
