import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({ baseDirectory: __dirname });

const eslintConfig = [
  {
    ignores: [
      "node_modules/**",
      ".next/**",
      // Turbopack's dev output — see the `distDir` note in next.config.ts.
      ".next-dev/**",
      "out/**",
      "build/**",
      "coverage/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  // Disables every stylistic rule that would fight Prettier. Must stay last.
  ...compat.extends("prettier"),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          caughtErrorsIgnorePattern: "^_",
        },
      ],
      "@typescript-eslint/consistent-type-imports": [
        "error",
        { prefer: "type-imports", fixStyle: "inline-type-imports" },
      ],
      // Business logic must never reach for `any`; it defeats the entire point
      // of the typed DTO layer.
      "@typescript-eslint/no-explicit-any": "error",
      "no-console": ["error", { allow: ["warn", "error"] }],
      eqeqeq: ["error", "smart"],
    },
  },
  {
    // The logger is the one module allowed to touch the console, and seeds are
    // operator-facing scripts whose output is the entire point.
    files: ["src/lib/logger.ts", "prisma/seed.ts", "src/lib/env.ts"],
    rules: { "no-console": "off" },
  },
];

export default eslintConfig;
