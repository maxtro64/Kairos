import { spawnSync } from "node:child_process";

const commands = [
  ["npm", ["run", "validate:env"]],
  ["npm", ["run", "db:generate"]],
  ["npm", ["run", "typecheck"]],
  ["npm", ["run", "lint:ci"]],
  ["npm", ["run", "test"]],
  ["npm", ["run", "build:ci"]],
];

for (const [command, args] of commands) {
  const result = spawnSync(command, args, { stdio: "inherit", shell: true });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}
