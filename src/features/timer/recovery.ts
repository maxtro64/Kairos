export type StoredFocusSession<TSession> = TSession & { localElapsed?: number };

export function parseStoredFocusSession<TSession>(stored: string | null) {
  if (!stored) return null;

  try {
    return JSON.parse(stored) as StoredFocusSession<TSession>;
  } catch {
    return null;
  }
}
