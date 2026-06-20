export function isCronAuthorized(request: Request, secret = process.env.CRON_SECRET) {
  if (!secret || secret.length < 32) return false;
  return request.headers.get("authorization") === `Bearer ${secret}`;
}
