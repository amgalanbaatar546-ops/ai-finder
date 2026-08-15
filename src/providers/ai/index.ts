import "server-only";

import { mn } from "@/i18n/dictionaries/mn";
import { env } from "@/lib/env";
import { ExternalServiceError, NotImplementedError } from "@/lib/errors";
import { logger } from "@/lib/logger";

import { GeminiVisionProvider } from "./gemini.provider";
import type { AIProvider } from "./types";

/**
 * AI provider resolution.
 *
 * **Google Gemini is the current provider.** It is wired first because it is
 * the cheapest capable vision model per image by a wide margin, and the cost of
 * a search is the number this business is built around — every uploaded photo
 * is a paid call, made before we know whether the visitor will ever place an
 * order.
 *
 * Nothing about that choice is permanent, and nothing outside this file knows
 * it was made. Callers depend on `AIProvider`; the implementation is selected
 * by `AI_PROVIDER`. Moving to OpenAI or Anthropic is a class in this directory
 * plus one environment variable — no call site changes, and `SearchQuery`
 * records which provider and model actually served each search, so the two can
 * be compared on real traffic rather than on benchmarks.
 *
 * The three unwired providers throw `NotImplementedError` rather than silently
 * falling back to Gemini. A misconfigured `AI_PROVIDER` that quietly bills a
 * different vendor than the one operations believes it is using is worse than a
 * boot-time failure.
 */

let cached: AIProvider | null = null;

export function getAiProvider(): AIProvider {
  cached ??= createAiProvider();
  return cached;
}

function createAiProvider(): AIProvider {
  switch (env.AI_PROVIDER) {
    case "gemini": {
      if (!env.GEMINI_API_KEY) {
        // A missing key is a deployment defect, but it surfaces on the first
        // upload rather than at boot — the AI layer is optional infrastructure
        // and the rest of the site must still serve without it. The log names
        // the variable; the customer sees only that the service is unavailable.
        logger.error("ai.provider_misconfigured", {
          provider: "gemini",
          hint: "AI_PROVIDER=gemini requires GEMINI_API_KEY.",
        });
        throw new ExternalServiceError("gemini", mn.errors.aiUnavailable);
      }

      return new GeminiVisionProvider({
        apiKey: env.GEMINI_API_KEY,
        model: env.GEMINI_VISION_MODEL,
        thinkingBudget: env.GEMINI_THINKING_BUDGET,
        timeoutMs: env.GEMINI_TIMEOUT_MS,
        maxAttempts: env.GEMINI_MAX_ATTEMPTS,
        retryBaseDelayMs: env.GEMINI_RETRY_BASE_DELAY_MS,
      });
    }

    case "openai":
    case "anthropic":
    case "azure-openai":
      throw new NotImplementedError(`ai:${env.AI_PROVIDER}`);
  }
}

/** Discards the memoised instance. Tests only. */
export function resetAiProvider(): void {
  cached = null;
}

/**
 * Re-exported for server callers only.
 *
 * This module is `server-only`, so importing it from a Client Component fails
 * the build — correctly, because it reads credentials. Client code that needs
 * the shared contract (the accepted MIME types, the identity shape) must import
 * `@/providers/ai/types` directly: that file holds no secrets, touches no
 * environment, and is safe on both sides of the boundary.
 */
export type {
  AIProvider,
  AiImage,
  AiUsage,
  AnalyseImageOptions,
  AnalyseImageResult,
  ProductDimensionsCm,
  ProductIdentity,
  SupportedImageMimeType,
} from "./types";

export { SUPPORTED_IMAGE_MIME_TYPES, isSupportedImageMimeType } from "./types";
