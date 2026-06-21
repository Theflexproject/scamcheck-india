import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
    // Dummy DSN so modules that import the db client load (postgres.js connects
    // lazily — no real connection is made in unit tests).
    env: {
      DATABASE_URL: "postgresql://test:test@localhost:5432/test",
    },
  },
});
