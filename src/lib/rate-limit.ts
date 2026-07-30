import "server-only";

import { env, features } from "@/lib/env";
import { logger } from "@/lib/logger";

/**
 * Rate limiting.
 *
 * Two implementations behind one interface:
 *
 *   InMemoryRateLimiter — correct only within a single process. Fine for local
 *     development and tests; useless on Vercel, where each concurrent function
 *     instance would keep its own counter and the effective limit multiplies by
 *     the number of instances.
 *
 *   UpstashRateLimiter — a fixed window in Redis over the REST API, so it works
 *     from any runtime including the Edge, and is shared by every instance.
 *     Implemented with `INCR` + `EXPIRE` in a single pipelined round trip
 *     rather than pulling in another SDK.
 *
 * A fixed window admits up to 2× the limit across a window boundary. That is a
 * deliberate trade: the sliding-window alternative costs a sorted-set write per
 * request, and for "don't let one visitor burn our AI budget" the simpler
 * primitive is sufficient. The AI cost ceiling in Phase 2 is enforced
 * separately against real spend, which is the control that actually matters.
 */

export interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  /** Seconds until the window resets. Sent as `Retry-After`. */
  retryAfterSeconds: number;
}

export interface RateLimitOptions {
  /** Maximum number of requests permitted inside the window. */
  limit: number;
  windowSeconds: number;
}

export interface RateLimiter {
  check(key: string, options: RateLimitOptions): Promise<RateLimitResult>;
}

class InMemoryRateLimiter implements RateLimiter {
  private readonly counters = new Map<string, { count: number; expiresAt: number }>();

  async check(key: string, options: RateLimitOptions): Promise<RateLimitResult> {
    const now = Date.now();
    const windowMs = options.windowSeconds * 1000;

    // Opportunistic sweep — without it a long-lived dev server leaks one entry
    // per unique key forever.
    if (this.counters.size > 10_000) {
      for (const [existingKey, entry] of this.counters) {
        if (entry.expiresAt <= now) this.counters.delete(existingKey);
      }
    }

    const existing = this.counters.get(key);
    const entry =
      existing && existing.expiresAt > now ? existing : { count: 0, expiresAt: now + windowMs };

    entry.count += 1;
    this.counters.set(key, entry);

    const remaining = Math.max(0, options.limit - entry.count);

    return {
      success: entry.count <= options.limit,
      limit: options.limit,
      remaining,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.expiresAt - now) / 1000)),
    };
  }
}

class UpstashRateLimiter implements RateLimiter {
  constructor(
    private readonly url: string,
    private readonly token: string,
  ) {}

  async check(key: string, options: RateLimitOptions): Promise<RateLimitResult> {
    const windowKey = `ratelimit:${key}:${Math.floor(Date.now() / (options.windowSeconds * 1000))}`;

    try {
      const response = await fetch(`${this.url}/pipeline`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify([
          ["INCR", windowKey],
          ["EXPIRE", windowKey, String(options.windowSeconds), "NX"],
        ]),
        cache: "no-store",
      });

      if (!response.ok) throw new Error(`Upstash responded ${response.status}`);

      const payload = (await response.json()) as Array<{ result?: number; error?: string }>;
      const count = payload[0]?.result ?? 0;

      return {
        success: count <= options.limit,
        limit: options.limit,
        remaining: Math.max(0, options.limit - count),
        retryAfterSeconds: options.windowSeconds,
      };
    } catch (error) {
      // Fail open. A Redis outage must not take down sign-in; the alternative
      // is a hard dependency on a cache for the critical path. The event is
      // logged loudly so the outage is still visible.
      logger.error("rate-limit.upstash_unavailable", { error, key });
      return {
        success: true,
        limit: options.limit,
        remaining: options.limit,
        retryAfterSeconds: 0,
      };
    }
  }
}

function createRateLimiter(): RateLimiter {
  if (features.distributedRateLimit) {
    return new UpstashRateLimiter(env.UPSTASH_REDIS_REST_URL!, env.UPSTASH_REDIS_REST_TOKEN!);
  }

  if (env.NODE_ENV === "production") {
    logger.warn("rate-limit.in_memory_in_production", {
      hint: "Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN for a shared limiter.",
    });
  }

  return new InMemoryRateLimiter();
}

export const rateLimiter = createRateLimiter();

/**
 * Named policies. Centralised so limits are reviewed as a set rather than
 * invented ad hoc at each call site.
 */
export const RateLimitPolicy = {
  /** Sign-in attempts per IP. Deliberately tight — this is the credential path. */
  AUTH_SIGN_IN: { limit: 10, windowSeconds: 15 * 60 },
  /** Magic-link emails per address. Guards our sending reputation. */
  AUTH_EMAIL: { limit: 5, windowSeconds: 60 * 60 },
  /** Image uploads per user. Each one costs a paid AI call downstream. */
  IMAGE_UPLOAD: { limit: 20, windowSeconds: 60 * 60 },
  /** AI analyses per user per hour. */
  AI_ANALYSIS: { limit: 30, windowSeconds: 60 * 60 },
  /** Marketplace searches per user. */
  SEARCH: { limit: 60, windowSeconds: 60 * 60 },
  /** Order request submissions. */
  ORDER_SUBMIT: { limit: 10, windowSeconds: 60 * 60 },
  /** Generic ceiling for any mutating server action. */
  MUTATION: { limit: 60, windowSeconds: 60 },
} as const satisfies Record<string, RateLimitOptions>;
