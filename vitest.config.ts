import path from "node:path";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    exclude: [
      "node_modules/**",
      ".next/**",
      ".local/**",
      "tests/e2e/**",
      "test-results/**",
      "playwright-report/**",
    ],
    css: true,
    pool: "forks",
    maxWorkers: 1,
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/features/**/*.{ts,tsx}", "src/lib/**/*.ts"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/generated/**",
        "src/app/**",
        "src/**/*.d.ts",
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 60,
        statements: 70,
      },
    },
  },
});
