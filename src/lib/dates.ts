export function fmtDate(d?: Date | string | null, fallback?: Date): string {
  try {
    if (!d) return (fallback ?? new Date()).toISOString();
    if (typeof d === "string") return new Date(d).toISOString();
    return d.toISOString();
  } catch {
    return (fallback ?? new Date()).toISOString();
  }
}

export function toDate(d?: Date | string | null, fallback?: Date): Date {
  try {
    if (!d) return fallback ?? new Date();
    return typeof d === "string" ? new Date(d) : d;
  } catch {
    return fallback ?? new Date();
  }
}
