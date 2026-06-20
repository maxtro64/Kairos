export function isAuthBypassEnabled() {
  return process.env.AUTH_BYPASS === "true" && process.env.APP_ENV !== "production";
}
