import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/features/doubts/service", () => ({
  listDoubts: vi.fn(),
  createDoubt: vi.fn(),
}));

vi.mock("@/lib/api", () => ({
  requireUserId: async () => "user-1",
  apiError: () => ({ status: 500, json: () => ({ error: "mock" }) }),
}));

import { listDoubts, createDoubt } from "@/features/doubts/service";
import { GET, POST } from "./route";

describe("/api/doubts route handlers", () => {
  const mockedListDoubts = vi.mocked(listDoubts);
  const mockedCreateDoubt = vi.mocked(createDoubt);

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("GET returns list from service", async () => {
    const response = {
      doubts: [{ id: "1" }],
      counts: { open: 1, all: 1, resolved: 0, archived: 0 },
    } as Awaited<ReturnType<typeof listDoubts>>;
    mockedListDoubts.mockResolvedValue(response);
    const req = new Request("http://localhost/api/doubts?status=open");
    const res = await GET(req);
    const body = await res.json();
    expect(body.doubts).toHaveLength(1);
    expect(body.counts.open).toBe(1);
  });

  it("POST creates doubt via service", async () => {
    const created = { id: "d1", title: "X" } as Awaited<ReturnType<typeof createDoubt>>;
    mockedCreateDoubt.mockResolvedValue(created);
    const payload = { title: "X", description: "desc", subtaskId: "s1" };
    const req = new Request("http://localhost/api/doubts", { method: "POST", body: JSON.stringify(payload) });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.doubt).toEqual(created);
  });
});
