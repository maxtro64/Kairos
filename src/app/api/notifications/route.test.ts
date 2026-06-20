import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/features/notifications/service", () => ({
  getNotificationCenter: vi.fn(),
  markAllNotificationsRead: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  requireUserId: async () => "user-1",
  apiError: () => ({ status: 500, json: () => ({ error: "mock" }) }),
}));

import { getNotificationCenter, markAllNotificationsRead } from "@/features/notifications/service";
import { GET, PATCH } from "./route";

describe("/api/notifications route handlers", () => {
  const mockedGetNotificationCenter = vi.mocked(getNotificationCenter);
  const mockedMarkAllNotificationsRead = vi.mocked(markAllNotificationsRead);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("GET returns center data from service", async () => {
    const response = {
      notifications: [{ id: "n1" }],
      unreadCount: 1,
    } as Awaited<ReturnType<typeof getNotificationCenter>>;
    mockedGetNotificationCenter.mockResolvedValue(response);
    const res = await GET();
    const body = await res.json();
    expect(body.notifications).toHaveLength(1);
    expect(body.unreadCount).toBe(1);
  });

  it("PATCH marks all read via service", async () => {
    const response = {
      notifications: [{ id: "n1", readAt: new Date() }],
      unreadCount: 0,
    } as Awaited<ReturnType<typeof markAllNotificationsRead>>;
    mockedMarkAllNotificationsRead.mockResolvedValue(response);
    const res = await PATCH();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.unreadCount).toBe(0);
  });
});
