import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
}));

const signInMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("@/auth", () => ({
  signIn: signInMock,
  signOut: vi.fn(),
}));

vi.mock("next-auth", () => ({
  AuthError: class AuthError extends Error {},
}));

vi.mock("bcryptjs", () => ({
  default: {
    hash: vi.fn().mockResolvedValue("hashed-password"),
  },
}));

vi.mock("next/navigation", () => ({
  redirect: vi.fn(),
}));

function signupForm(email = "student@example.com") {
  const formData = new FormData();
  formData.set("name", "Student One");
  formData.set("email", email);
  formData.set("password", "supersecure");
  return formData;
}

describe("signupAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns a stable error when the database is unavailable", async () => {
    const { signupAction } = await import("@/features/auth/actions");

    prismaMock.user.findUnique.mockRejectedValue(
      new Error("Can't reach database server at 127.0.0.1:5432"),
    );

    const result = await signupAction({}, signupForm("db-down@example.com"));

    expect(result.error).toContain("cannot reach the database");
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(signInMock).not.toHaveBeenCalled();
  });

  it("does not create a duplicate user", async () => {
    const { signupAction } = await import("@/features/auth/actions");

    prismaMock.user.findUnique.mockResolvedValue({ id: "existing-user" });

    const result = await signupAction({}, signupForm("duplicate@example.com"));

    expect(result).toEqual({
      error: "Unable to create an account with those details.",
    });
    expect(prismaMock.user.create).not.toHaveBeenCalled();
  });
});
