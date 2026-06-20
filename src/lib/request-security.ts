const mutatingMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isMutatingMethod(method: string) {
  return mutatingMethods.has(method.toUpperCase());
}

export function isAllowedMutationOrigin(request: Request) {
  if (!isMutatingMethod(request.method)) return true;

  const origin = request.headers.get("origin");
  if (!origin) return true;

  const requestUrl = new URL(request.url);
  const allowedOrigins = new Set<string>([requestUrl.origin]);

  if (process.env.NEXT_PUBLIC_APP_URL) {
    allowedOrigins.add(new URL(process.env.NEXT_PUBLIC_APP_URL).origin);
  }

  if (process.env.AUTH_URL) {
    allowedOrigins.add(new URL(process.env.AUTH_URL).origin);
  }

  return allowedOrigins.has(new URL(origin).origin);
}
