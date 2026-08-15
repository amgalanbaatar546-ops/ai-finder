import type { AiProviderKind, SearchSource, SearchStatus } from "@prisma/client";

import type { ProductDto } from "@/types/dto/product.dto";

/**
 * Search DTOs.
 *
 * `SearchQuery` doubles as the user's history and as the ledger for AI spend,
 * and those two audiences need different columns. `SearchResultDto` is what the
 * person who just uploaded a photo sees; the cost fields stay server-side
 * except for the operator view, because what we pay per identification is
 * commercial information rather than something a customer needs.
 */
export interface SearchResultDto {
  searchId: string;
  status: SearchStatus;
  source: SearchSource;
  product: ProductDto;
  /** Ready-to-paste marketplace queries, most specific first. */
  searchQueries: string[];
  /** 0–1. Below `LOW_CONFIDENCE_THRESHOLD` the UI asks for a better photo. */
  confidence: number;
  createdAt: Date;
}

/** A row in the customer's own search history. */
export interface SearchHistoryItemDto {
  id: string;
  status: SearchStatus;
  productName: string | null;
  thumbnailUrl: string | null;
  confidence: number | null;
  createdAt: Date;
}

/** Operator-facing. Carries the spend columns a customer must never receive. */
export interface SearchCostDto {
  id: string;
  provider: AiProviderKind | null;
  model: string | null;
  latencyMs: number | null;
  tokensIn: number | null;
  tokensOut: number | null;
  costUsd: number | null;
  createdAt: Date;
}

/**
 * Below this, the identification is shown with a warning rather than presented
 * as fact. Chosen deliberately rather than left implicit: acting on a wrong
 * identification means buying the wrong item abroad and paying to ship it.
 */
export const LOW_CONFIDENCE_THRESHOLD = 0.6;
