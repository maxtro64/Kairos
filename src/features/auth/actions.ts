"use server";

import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

import { signIn, signOut } from "@/auth";
import { authSchema } from "@/features/auth/validation";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

export type AuthActionState = {
  error?: string;
};

function isDatabaseConnectionError(error: unknown) {
  if (!(error instanceof Error)) return false;

  return (
    error.message.includes("Can't reach database server") ||
    error.message.includes("ECONNREFUSED") ||
    error.message.includes("Connection refused")
  );
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawEmail = String(formData.get("email") ?? "").toLowerCase();
  const authBudget = checkRateLimit(`auth:login:${rawEmail || "unknown"}`, {
    limit: 6,
    windowMs: 5 * 60_000,
  });

  if (!authBudget.allowed) {
    return { error: "Too many login attempts. Try again shortly." };
  }

  const parsed = authSchema.omit({ name: true }).safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Enter a valid email and a password with at least 8 characters." };
  }

  try {
    await signIn("credentials", {
      email: parsed.data.email.toLowerCase(),
      password: parsed.data.password,
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }

    throw error;
  }

  return {};
}

export async function signupAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const rawEmail = String(formData.get("email") ?? "").toLowerCase();
  const signupBudget = checkRateLimit(`auth:signup:${rawEmail || "unknown"}`, {
    limit: 4,
    windowMs: 10 * 60_000,
  });

  if (!signupBudget.allowed) {
    return { error: "Too many signup attempts. Try again shortly." };
  }

  const parsed = authSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: "Add your name, a valid email, and a password with at least 8 characters.",
    };
  }

  const email = parsed.data.email.toLowerCase();

  try {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      return { error: "Unable to create an account with those details." };
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);

    await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        profile: {
          create: {},
        },
      },
    });
  } catch (error) {
    if (isDatabaseConnectionError(error)) {
      return {
        error:
          "Kairos cannot reach the database right now. Check DATABASE_URL and PostgreSQL, then try again.",
      };
    }

    throw error;
  }

  try {
    await signIn("credentials", {
      email,
      password: parsed.data.password,
      redirectTo: "/onboarding",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created, but sign in failed. Try logging in." };
    }

    throw error;
  }

  return {};
}

export async function logoutAction() {
  await signOut({ redirectTo: "/login" });
}

export async function redirectToGoogle() {
  redirect("/api/auth/signin/google");
}
