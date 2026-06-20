import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const shadowDb = mkdtempSync(join(tmpdir(), "kairos-shadow-"));

try {
  const result = spawnSync(
    "npx",
    [
      "prisma",
      "migrate",
      "diff",
      "--from-empty",
      "--to-schema",
      "prisma/schema.prisma",
      "--script",
    ],
    {
      stdio: "pipe",
      shell: true,
      encoding: "utf8",
    },
  );

  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    process.exit(result.status ?? 1);
  }

  if (!result.stdout.includes("CREATE TABLE")) {
    console.error("Migration check failed: Prisma diff did not produce table DDL.");
    process.exit(1);
  }

  console.log("Migration check passed: Prisma schema can produce SQL DDL.");
} finally {
  rmSync(shadowDb, { recursive: true, force: true });
}
