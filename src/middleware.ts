import NextAuth from "next-auth";

import { authConfig } from "@/auth.config";
import { isAuthBypassEnabled } from "@/lib/auth-bypass";
import { isAllowedMutationOrigin } from "@/lib/request-security";

const protectedRoutes = [
  "/dashboard",
  "/mission",
  "/notifications",
  "/profile",
  "/achievements",
  "/goals",
  "/roadmaps",
  "/learning-tree",
  "/tasks",
  "/planning",
  "/calendar",
  "/focus",
  "/notes",
  "/doubts",
  "/journal",
  "/reports",
  "/concepts",
  "/revision",
  "/revision-hub",
  "/challenges",
  "/flashcards",
  "/analytics",
  "/onboarding",
  "/ai-chat",
  "/settings",
];
const { auth } = NextAuth(authConfig);

export default auth((req) => {
  if (req.nextUrl.pathname.startsWith("/api/") && !isAllowedMutationOrigin(req)) {
    return Response.json({ error: "Forbidden origin" }, { status: 403 });
  }

  if (isAuthBypassEnabled()) {
    return;
  }

  const isProtected = protectedRoutes.some((route) =>
    req.nextUrl.pathname.startsWith(route),
  );

  if (isProtected && !req.auth) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", req.nextUrl.href);
    return Response.redirect(loginUrl);
  }
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
