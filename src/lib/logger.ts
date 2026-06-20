type LogContext = Record<string, unknown>;

function sanitize(context: LogContext = {}) {
  return Object.fromEntries(
    Object.entries(context).filter(([key]) => {
      const normalized = key.toLowerCase();
      return (
        !normalized.includes("password") &&
        !normalized.includes("secret") &&
        !normalized.includes("token") &&
        !normalized.includes("key")
      );
    }),
  );
}

export const logger = {
  info(message: string, context?: LogContext) {
    console.info(JSON.stringify({ level: "info", message, ...sanitize(context) }));
  },
  warn(message: string, context?: LogContext) {
    console.warn(JSON.stringify({ level: "warn", message, ...sanitize(context) }));
  },
  error(message: string, error: unknown, context?: LogContext) {
    const errorContext =
      error instanceof Error
        ? { errorName: error.name, errorMessage: error.message }
        : { errorMessage: String(error) };
    console.error(
      JSON.stringify({ level: "error", message, ...errorContext, ...sanitize(context) }),
    );
  },
};
