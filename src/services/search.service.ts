import "server-only";

import { SearchSource, SearchStatus } from "@prisma/client";

import { mn } from "@/i18n/dictionaries/mn";
import { RateLimitError, isAppError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { getAiProvider } from "@/providers/ai";
import type { AiImage } from "@/providers/ai";
import { productRepository } from "@/repositories/product.repository";
import { searchRepository } from "@/repositories/search.repository";
import { SettingKey, settingRepository } from "@/repositories/setting.repository";
import { prisma } from "@/lib/prisma";
import { toProductDtoWithBrand } from "@/repositories/product.mapper";
import type { SearchResultDto } from "@/types/dto/search.dto";

/**
 * Photo → product identification.
 *
 * This is the one place the three halves of the feature meet: the paid AI call,
 * the catalogue the answer is folded into, and the ledger that records what it
 * cost. Framework-free by design — no React, no Next.js — so it is testable
 * without a harness and callable from a Server Action, a queue worker or a
 * batch job without change.
 *
 * Ordering is deliberate. The allowance is checked *before* the provider is
 * called, because the point of an allowance is to not spend the money. The
 * database write happens *after*, in one transaction, because a product row
 * without the search that produced it is orphaned data and a search row
 * pointing at a product that was never created is a broken foreign key.
 */

/** Applied when the setting row is missing or unreadable. Matches the seed. */
const DEFAULT_FREE_SEARCHES_PER_DAY = 10;

export interface AnalysePhotoInput {
  image: AiImage;
  hint?: string;
}

export interface AnalysePhotoContext {
  /** Null for a visitor who has not signed in. The allowance is skipped then;
   *  the action's IP-keyed rate limit is what protects the budget. */
  userId: string | null;
  ipHash: string | null;
}

export const searchService = {
  async analysePhoto(input: AnalysePhotoInput, ctx: AnalysePhotoContext): Promise<SearchResultDto> {
    if (ctx.userId) await assertWithinDailyAllowance(ctx.userId);

    const provider = getAiProvider();

    let identity;
    let usage;

    try {
      ({ identity, usage } = await provider.analyseImage(input.image, { hint: input.hint }));
    } catch (error) {
      // A failed identification is still a billed call, so it still belongs in
      // the ledger — a cost record containing only the successes understates
      // what the feature costs to run. Best-effort: the customer already has
      // their error, and a telemetry write must not turn one failure into two.
      await searchRepository
        .recordFailure({
          userId: ctx.userId,
          source: SearchSource.IMAGE_UPLOAD,
          errorCode: isAppError(error) ? error.code : "UNKNOWN",
          ipHash: ctx.ipHash,
        })
        .catch((writeError: unknown) => {
          logger.error("search.failure_not_recorded", { error: writeError });
        });

      throw error;
    }

    // One transaction: the product, and the search that points at it.
    const { product, searchId } = await prisma.$transaction(async (tx) => {
      const created = await productRepository.resolveFromIdentity(identity, tx);

      const id = await searchRepository.recordSuccess(
        {
          userId: ctx.userId,
          productId: created.id,
          source: SearchSource.IMAGE_UPLOAD,
          status: SearchStatus.COMPLETED,
          confidence: identity.confidence,
          ipHash: ctx.ipHash,
          ai: {
            provider: usage.provider,
            model: usage.model,
            latencyMs: usage.latencyMs,
            tokensIn: usage.tokensIn,
            tokensOut: usage.tokensOut,
            costUsd: usage.costUsd,
          },
        },
        tx,
      );

      // Re-read through the relations the DTO needs. Cheap, and it means the
      // response describes the row that was actually committed rather than the
      // object we hoped to write.
      const withRelations = await tx.product.findUniqueOrThrow({
        where: { id: created.id },
        include: { brand: { select: { name: true } }, category: { select: { name: true } } },
      });

      return { product: withRelations, searchId: id };
    });

    return {
      searchId,
      status: SearchStatus.COMPLETED,
      source: SearchSource.IMAGE_UPLOAD,
      product: toProductDtoWithBrand(product),
      // Held on the DTO rather than the product row: these are queries for
      // *this* search, and Phase 3's marketplace adapters consume them
      // directly. Persisting them per product would mean re-deciding which
      // search's phrasing wins.
      searchQueries: identity.searchQueries,
      confidence: identity.confidence,
      createdAt: new Date(),
    };
  },
};

/**
 * The free daily allowance.
 *
 * Distinct from the rate limiter, which is abuse protection measured in
 * requests per window and fails open on a Redis outage. This is a *product*
 * limit measured against real usage in the database, and it must not fail open
 * — every search past it is money spent on someone who has not paid.
 */
async function assertWithinDailyAllowance(userId: string): Promise<void> {
  const limit = await settingRepository.getNumber(
    SettingKey.MAX_FREE_SEARCHES_PER_DAY,
    DEFAULT_FREE_SEARCHES_PER_DAY,
  );

  // Zero disables the allowance entirely, which is how an operator turns the
  // feature on for everyone without editing code.
  if (limit <= 0) return;

  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);

  const used = await searchRepository.countForUserSince(userId, since);
  if (used < limit) return;

  const secondsUntilTomorrow = Math.max(
    60,
    Math.ceil((since.getTime() + 24 * 60 * 60 * 1000 - Date.now()) / 1000),
  );

  throw new RateLimitError(secondsUntilTomorrow, mn.errors.aiDailyLimitReached);
}
