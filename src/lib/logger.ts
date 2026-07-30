import { env, isProduction } from "@/lib/env";

/**
 * Structured logger.
 *
 * Dependency-free on purpose: Pino and Winston both pull native or Node-only
 * code that complicates the Edge runtime and the bundle. What we actually need
 * — levels, JSON output, and a request-scoped child — is thirty lines.
 *
 * Production emits one JSON object per line, which Vercel, Datadog and Loki all
 * parse natively. Development emits a readable single line, because a human is
 * reading it.
 */

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 } as const;

export type LogLevel = keyof typeof LEVELS;

/** Structured metadata. `unknown` — not `any` — so values must be narrowed. */
export type LogContext = Record<string, unknown>;

const threshold = LEVELS[env.LOG_LEVEL ?? "info"] ?? LEVELS.info;

/**
 * Keys whose values must never reach a log sink, in any environment.
 * Matched case-insensitively as substrings, so `stripeSecretKey` and
 * `user_password` are both caught.
 */
const REDACTED_KEYS = [
  "password",
  "secret",
  "token",
  "apikey",
  "api_key",
  "authorization",
  "cookie",
  "sessiontoken",
  "creditcard",
  "cvv",
];

function redact(context: LogContext): LogContext {
  const output: LogContext = {};

  for (const [key, value] of Object.entries(context)) {
    const isSensitive = REDACTED_KEYS.some((needle) => key.toLowerCase().includes(needle));

    if (isSensitive) {
      output[key] = "[redacted]";
    } else if (value instanceof Error) {
      output[key] = {
        name: value.name,
        message: value.message,
        stack: isProduction ? undefined : value.stack,
      };
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      output[key] = redact(value as LogContext);
    } else {
      output[key] = value;
    }
  }

  return output;
}

function write(level: LogLevel, message: string, context: LogContext = {}): void {
  if (LEVELS[level] < threshold) return;

  const payload = {
    level,
    time: new Date().toISOString(),
    message,
    ...redact(context),
  };

  const sink = level === "error" ? console.error : level === "warn" ? console.warn : console.log;

  if (isProduction) {
    sink(JSON.stringify(payload));
    return;
  }

  const extras = Object.keys(context).length > 0 ? ` ${JSON.stringify(redact(context))}` : "";
  sink(`[${level.toUpperCase()}] ${message}${extras}`);
}

export interface Logger {
  debug(message: string, context?: LogContext): void;
  info(message: string, context?: LogContext): void;
  warn(message: string, context?: LogContext): void;
  error(message: string, context?: LogContext): void;
  /** Returns a logger that stamps `bindings` onto every subsequent line. */
  child(bindings: LogContext): Logger;
}

function createLogger(bindings: LogContext = {}): Logger {
  return {
    debug: (message, context) => write("debug", message, { ...bindings, ...context }),
    info: (message, context) => write("info", message, { ...bindings, ...context }),
    warn: (message, context) => write("warn", message, { ...bindings, ...context }),
    error: (message, context) => write("error", message, { ...bindings, ...context }),
    child: (childBindings) => createLogger({ ...bindings, ...childBindings }),
  };
}

export const logger = createLogger();
