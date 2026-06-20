import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { checkRateLimit } from "@/lib/rate-limit";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

function isDatabaseConnectionError(error: unknown) {
  if (!(error instanceof Error)) return false;

  return (
    error.message.includes("Can't reach database server") ||
    error.message.includes("ECONNREFUSED") ||
    error.message.includes("Connection refused")
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  trustHost: process.env.APP_ENV !== "production",
  useSecureCookies: process.env.APP_ENV === "production" || process.env.NODE_ENV === "production",
  providers: [
    ...authConfig.providers,
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const loginBudget = checkRateLimit(
          `auth:credentials:${parsed.data.email.toLowerCase()}`,
          {
            limit: 8,
            windowMs: 5 * 60_000,
          },
        );

        if (!loginBudget.allowed) {
          return null;
        }

        let user;

        try {
          user = await prisma.user.findUnique({
            where: { email: parsed.data.email.toLowerCase() },
          });
        } catch (error) {
          if (isDatabaseConnectionError(error)) {
            return null;
          }

          throw error;
        }

        if (!user?.passwordHash) {
          return null;
        }

        const passwordMatches = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );

        if (!passwordMatches) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
          role: user.role,
        };
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 12,
  },
  jwt: {
    maxAge: 60 * 60 * 24 * 7,
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role =
          "role" in user && (user.role === "ADMIN" || user.role === "STUDENT")
            ? user.role
            : "STUDENT";
      }

      return token;
    },
    session({ session, token }) {
      session.user.id = typeof token.id === "string" ? token.id : "";
      session.user.role =
        token.role === "ADMIN" || token.role === "STUDENT" ? token.role : "STUDENT";
      return session;
    },
  },
});
