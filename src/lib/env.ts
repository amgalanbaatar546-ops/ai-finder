import "server-only";

import { z } from "zod";

/**
 * Server environment — validated once, at module load.
 *
 * Why fail fast
 * -------------
 * A missing `AUTH_SECRET` or a malformed `DATABASE_URL` is a deployment defect,
 * not a runtime condition. Discovering it when the first customer submits an
 * order request is unacceptable; discovering it when the process boots is free.
 * The container refuses to start, the deploy is rolled back, nobody is paged.
 *
 * Optional integrations
 * ---------------------
 * Not every capability is wired in every environment. Rather than making the
 * whole app hostage to a Stripe key it does not yet need, optional providers
 * degrade into feature flags (see `features` below) that the UI reads to hide
 * what it cannot deliver.
 */

/** Treats `FOO=""` in a `.env` file as "not set", which is what an author means. */
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());

const optionalEmail = z.preprocess(emptyToUndefined, z.email().optional());

const booleanish = z.preprocess(
  (value) => (typeof value === "string" ? value.toLowerCase() === "true" : value),
  z.boolean(),
);

const postgresUrl = z
  .string()
  .min(1)
  .refine(
    (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
    "must be a PostgreSQL connection string",
  );

const currencyCode = z.string().length(3).toUpperCase();

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // ---- Database ----------------------------------------------------------
  DATABASE_URL: postgresUrl,
  // Only `prisma migrate` needs the direct connection, so the app can boot
  // without it; the migration command fails loudly on its own if it is absent.
  DATABASE_URL_UNPOOLED: z.preprocess(emptyToUndefined, postgresUrl.optional()),

  // ---- Auth --------------------------------------------------------------
  AUTH_SECRET: z.string().min(16, "AUTH_SECRET must be at least 16 characters"),
  AUTH_TRUST_HOST: booleanish.default(true),
  AUTH_GOOGLE_ID: optionalString,
  AUTH_GOOGLE_SECRET: optionalString,
  AUTH_GITHUB_ID: optionalString,
  AUTH_GITHUB_SECRET: optionalString,

  // ---- Email -------------------------------------------------------------
  RESEND_API_KEY: optionalString,
  EMAIL_FROM: z.string().min(1).default("AI Shopping Finder <no-reply@example.com>"),
  ADMIN_NOTIFICATION_EMAIL: optionalEmail,

  // ---- AI (Phase 2) ------------------------------------------------------
  AI_PROVIDER: z.enum(["openai", "gemini", "anthropic", "azure-openai"]).default("openai"),
  OPENAI_API_KEY: optionalString,
  OPENAI_VISION_MODEL: z.string().default("gpt-4o-mini"),
  GEMINI_API_KEY: optionalString,
  GEMINI_VISION_MODEL: z.string().default("gemini-2.0-flash"),
  ANTHROPIC_API_KEY: optionalString,
  ANTHROPIC_VISION_MODEL: z.string().default("claude-sonnet-5"),
  AZURE_OPENAI_API_KEY: optionalString,
  AZURE_OPENAI_ENDPOINT: optionalString,
  AZURE_OPENAI_DEPLOYMENT: optionalString,

  // ---- Storage (Phase 2) -------------------------------------------------
  UPLOADTHING_TOKEN: optionalString,
  BLOB_READ_WRITE_TOKEN: optionalString,

  // ---- Currency (Phase 3) ------------------------------------------------
  FX_BASE_CURRENCY: currencyCode.default("USD"),
  FX_SETTLEMENT_CURRENCY: currencyCode.default("MNT"),
  EXCHANGE_RATE_API_KEY: optionalString,

  // ---- Rate limiting -----------------------------------------------------
  UPSTASH_REDIS_REST_URL: optionalString,
  UPSTASH_REDIS_REST_TOKEN: optionalString,

  // ---- Payments (future) -------------------------------------------------
  STRIPE_SECRET_KEY: optionalString,
  STRIPE_WEBHOOK_SECRET: optionalString,

  // ---- Observability -----------------------------------------------------
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

type ServerEnv = z.infer<typeof serverSchema>;

function loadEnv(): ServerEnv {
  // Docker builds and unit tests compile the app without production secrets.
  // The escape hatch is explicit and never set by the runtime itself.
  if (process.env.SKIP_ENV_VALIDATION === "true") {
    return process.env as unknown as ServerEnv;
  }

  const parsed = serverSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  • ${issue.path.join(".") || "(root)"}: ${issue.message}`)
      .join("\n");

    console.error(`\n❌ Invalid environment configuration:\n${details}\n`);
    throw new Error("Invalid environment configuration. See the errors above.");
  }

  if (parsed.data.NODE_ENV === "production" && parsed.data.AUTH_SECRET.length < 32) {
    throw new Error("AUTH_SECRET must be at least 32 characters in production.");
  }

  return parsed.data;
}

export const env = loadEnv();

/**
 * Capability flags derived from which credentials are actually present.
 * The UI reads these instead of testing for env vars, so a provider can be
 * enabled or disabled entirely through configuration.
 */
export const features = {
  googleAuth: Boolean(env.AUTH_GOOGLE_ID && env.AUTH_GOOGLE_SECRET),
  githubAuth: Boolean(env.AUTH_GITHUB_ID && env.AUTH_GITHUB_SECRET),
  emailAuth: Boolean(env.RESEND_API_KEY),
  transactionalEmail: Boolean(env.RESEND_API_KEY),
  uploads: Boolean(env.UPLOADTHING_TOKEN),
  distributedRateLimit: Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN),
  payments: Boolean(env.STRIPE_SECRET_KEY),
} as const;

export const isProduction = env.NODE_ENV === "production";
export const isDevelopment = env.NODE_ENV === "development";
export const isTest = env.NODE_ENV === "test";
