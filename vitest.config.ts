import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/**
 * Unit + component tests only. End-to-end coverage (Playwright) drives a real
 * browser against a real database and therefore lives outside this config —
 * mixing the two makes the fast suite slow, and nobody runs a slow suite.
 */
export default defineConfig({
  plugins: [react()],
  // Resolves the `@/*` alias from tsconfig.json natively, so the alias is
  // defined in exactly one place and cannot drift between build and test.
  resolve: { tsconfigPaths: true },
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
      include: ["src/services/**", "src/lib/**", "src/utils/**"],
      exclude: ["**/*.d.ts", "**/index.ts"],
    },
  },
});
