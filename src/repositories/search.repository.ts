import "server-only";

import { type AiProviderKind, Prisma, type SearchSource, SearchStatus } from "@prisma/client";

import { BaseRepository, type PrismaTransaction } from "@/repositories/base.repository";
import type { SearchHistoryItemDto } from "@/types/dto/search.dto";
import { toCursorPage, type CursorPage } from "@/types/pagination";

export interface RecordSearchInput {
  /** Null for a visitor who has not signed in yet. */
  userId: string | null;
  productId: string;
  source: SearchSource;
  status: SearchStatus;
  confidence: number;
  ipHash: string | null;
  ai: {
    provider: AiProviderKind;
    model: string;
    latencyMs: number;
    tokensIn: number | null;
    tokensOut: number | null;
    costUsd: number | null;
  };
}

export interface RecordFailedSearchInput {
  userId: string | null;
  source: SearchSource;
  errorCode: string;
  ipHash: string | null;
}

/**
 * Data access for searches.
 *
 * `SearchQuery` serves two audiences from one table: it is the customer's
 * search history, and it is the ledger for AI spend. The second is the reason
 * failures are written too — an unrecognised photograph is billed exactly like
 * a recognised one, and a ledger that records only the successes understates
 * what the feature costs to run.
 */
class SearchRepository extends BaseRepository {
  /** Written in the caller's transaction so the search and its product commit together. */
  async recordSuccess(input: RecordSearchInput, tx?: PrismaTransaction): Promise<string> {
    const db = tx ?? this.db;

    const search = await db.searchQuery.create({
      data: {
        userId: input.userId,
        productId: input.productId,
        source: input.source,
        status: input.status,
        confidence: input.confidence,
        ipHash: input.ipHash,
        aiProvider: input.ai.provider,
        aiModel: input.ai.model,
        aiLatencyMs: input.ai.latencyMs,
        aiTokensIn: input.ai.tokensIn,
        aiTokensOut: input.ai.tokensOut,
        // `Decimal(12,6)`. Rounding at the boundary means the figure that was
        // logged is the figure that is stored.
        aiCostUsd:
          input.ai.costUsd === null ? null : new Prisma.Decimal(input.ai.costUsd.toFixed(6)),
      },
      select: { id: true },
    });

    return search.id;
  }

  /**
   * A search that produced no product. Deliberately best-effort: the customer
   * has already seen their error, and failing to write telemetry must not turn
   * one failure into two.
   */
  async recordFailure(input: RecordFailedSearchInput): Promise<void> {
    await this.db.searchQuery.create({
      data: {
        userId: input.userId,
        source: input.source,
        status: SearchStatus.FAILED,
        errorCode: input.errorCode,
        ipHash: input.ipHash,
      },
    });
  }

  /**
   * The customer's own history, newest first.
   *
   * Cursor-paginated rather than offset: history grows without bound, and
   * `OFFSET 5000` is a sequential scan. The UUIDv7 primary key is time-ordered,
   * so the id doubles as the cursor.
   */
  async listForUser(
    userId: string,
    request: { cursor?: string; limit: number },
  ): Promise<CursorPage<SearchHistoryItemDto>> {
    const rows = await this.db.searchQuery.findMany({
      where: { userId },
      // One extra row is how we learn whether more exist without a second query.
      take: request.limit + 1,
      ...(request.cursor ? { cursor: { id: request.cursor }, skip: 1 } : {}),
      orderBy: { id: "desc" },
      include: { product: { select: { name: true, primaryImageUrl: true } } },
    });

    const items: SearchHistoryItemDto[] = rows.map((row) => ({
      id: row.id,
      status: row.status,
      productName: row.product?.name ?? null,
      thumbnailUrl: row.product?.primaryImageUrl ?? null,
      confidence: row.confidence,
      createdAt: row.createdAt,
    }));

    return toCursorPage(items, request.limit);
  }

  countForUser(userId: string): Promise<number> {
    return this.db.searchQuery.count({ where: { userId } });
  }

  /** Searches a user has run since `since`. Enforces the free daily allowance. */
  countForUserSince(userId: string, since: Date): Promise<number> {
    return this.db.searchQuery.count({ where: { userId, createdAt: { gte: since } } });
  }
}

export const searchRepository = new SearchRepository();
