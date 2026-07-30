/**
 * Pagination contracts.
 *
 * Two strategies, deliberately:
 *
 *   Offset pagination for admin tables, where an operator needs "page 7 of 42"
 *   and a total count.
 *
 *   Cursor pagination for user-facing infinite scroll, where `OFFSET 10000` is
 *   a sequential scan and rows shifting between pages causes duplicates. The
 *   UUIDv7 primary keys are time-ordered, so the id doubles as the cursor.
 */

export interface OffsetPageRequest {
  page: number;
  pageSize: number;
}

export interface OffsetPage<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface CursorPageRequest {
  /** Id of the last item from the previous page. */
  cursor?: string;
  limit: number;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export function toOffsetPage<T>(
  items: T[],
  totalItems: number,
  request: OffsetPageRequest,
): OffsetPage<T> {
  const totalPages = Math.max(1, Math.ceil(totalItems / request.pageSize));

  return {
    items,
    page: request.page,
    pageSize: request.pageSize,
    totalItems,
    totalPages,
    hasNextPage: request.page < totalPages,
    hasPreviousPage: request.page > 1,
  };
}

/**
 * Builds a cursor page from a result set fetched with `take: limit + 1` — the
 * extra row is how we know whether more exist without a second count query.
 */
export function toCursorPage<T extends { id: string }>(rows: T[], limit: number): CursorPage<T> {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;

  return {
    items,
    nextCursor: hasMore ? (items[items.length - 1]?.id ?? null) : null,
    hasMore,
  };
}
