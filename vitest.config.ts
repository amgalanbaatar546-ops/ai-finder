import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Unit + component tests only. End-to-end coverage (Playwright) drives a real
 * browser against a real database and therefore lives outside this config —
 * mixing the two makes the fast suite slow, and nobody runs a slow suite.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Resolves the `@/*` alias from tsconfig.json natively, so the alias is
    // defined in exactly one place and cannot drift between build and test.
    tsconfigPaths: true,
    alias: {
      // See `vitest.server-only.ts` — the real marker package throws on import
      // outside a React Server Component, which would make every server module
      // untestable. Only the test resolver is affected; `next build` still
      // resolves the real package and still rejects a client import.
      "server-only": fileURLToPath(new URL("./vitest.server-only.ts", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./vitest.setup.ts"],
    include: ["src/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["node_modules", ".next", "e2e"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      // The price, shipping and customs engines are pure functions and the
      // financial core of the product — they carry the strictest thresholds.
      include: ["src/services/**", "src/lib/**", "src/utils/**", "src/providers/**"],
      exclude: ["**/*.d.ts", "**/index.ts"],
    },
  },
});
