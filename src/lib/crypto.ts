import "server-only";

import { createHash, randomBytes, randomUUID, timingSafeEqual } from "node:crypto";

import { env } from "@/lib/env";

/**
 * Hashing and token helpers.
 *
 * Privacy position: we never store a raw IP address. An IP is personal data
 * under GDPR and Mongolia's Law on Personal Data Protection, but we still need
 * to answer "is this the same visitor?" for rate limiting and abuse review.
 * A keyed, truncated hash answers that question without retaining the identity,
 * and truncation makes the rainbow-table attack on a 32-bit address space
 * (which is otherwise trivially enumerable) useless against a salted digest.
 */

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Keyed, truncated digest of a client IP. Stored in `ipHash` columns. */
export function hashIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  return sha256Hex(`${env.AUTH_SECRET}:${ip.trim()}`).slice(0, 32);
}

/** Content hash used to deduplicate uploads and reuse paid AI analyses. */
export function checksumOf(buffer: ArrayBuffer | Uint8Array): string {
  const view = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return createHash("sha256").update(view).digest("hex");
}

/** URL-safe random token for share slugs and one-time links. */
export function secureToken(byteLength = 32): string {
  return randomBytes(byteLength).toString("base64url");
}

export function newRequestId(): string {
  return randomUUID();
}

/** Constant-time comparison for secrets — protects against timing oracles. */
export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);
  if (bufferA.length !== bufferB.length) return false;
  return timingSafeEqual(bufferA, bufferB);
}
