import { validateEnv } from "@/lib/env-schema";

export { validateEnv } from "@/lib/env-schema";

export const env = validateEnv({
  ...process.env,
  APP_ENV: process.env.APP_ENV ?? "local",
});
