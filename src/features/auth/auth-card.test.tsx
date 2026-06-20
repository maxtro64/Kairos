import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AuthCard } from "@/features/auth/auth-card";

vi.mock("@/features/auth/actions", () => ({
  loginAction: vi.fn(),
  signupAction: vi.fn(),
}));

vi.mock("react", async () => {
  const actual = await vi.importActual<typeof import("react")>("react");
  return {
    ...actual,
    useActionState: () => [{}, vi.fn(), false],
  };
});

describe("AuthCard", () => {
  it("renders the login flow with required fields", () => {
    render(<AuthCard mode="login" />);

    expect(screen.getByText("Welcome back")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("arjun.kumar@learnos.com")).toHaveAttribute(
      "type",
      "email",
    );
    expect(screen.getByPlaceholderText("••••••••")).toHaveAttribute("minLength", "8");
  });

  it("renders the signup flow with onboarding-oriented copy", () => {
    render(<AuthCard mode="signup" />);

    expect(screen.getByText("Create your account")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Arjun Kumar")).toBeRequired();
    expect(screen.getByRole("button", { name: /Deploy Onboarding/i })).toBeEnabled();
  });
});
