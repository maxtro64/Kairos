import type { DefaultSession } from "next-auth";
type KairosRole = "STUDENT" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: KairosRole;
    } & DefaultSession["user"];
  }

  interface User {
    role?: KairosRole;
  }
}
