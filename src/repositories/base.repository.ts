import "server-only";

import { prisma } from "@/lib/prisma";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, type OffsetPageRequest } from "@/types/pagination";

/**
 * Base class for every repository.
 *
 * Why a thin base rather than a generic `Repository<T>`
 * ----------------------------------------------------
 * The textbook generic repository — `find(id)`, `save(entity)` over a type
 * parameter — erases exactly what makes Prisma worth using: the per-model
 * `select`/`include` types that make an invalid query a compile error. Wrapping
 * that in generics buys portability we will never exercise (we are not
 * migrating off Postgres) and costs type safety on every query.
 *
 * So this base owns only what genuinely must not be re-implemented per entity:
 *
 *   1. The soft-delete predicate. Prisma has no global filter, so `deletedAt:
 *      null` would otherwise have to be remembered at hundreds of call sites,
 *      and forgetting it once leaks deleted data. `notDeleted()` is the reason
 *      every read goes through a repository.
 *   2. Pagination argument normalisation, so a hostile `pageSize=100000` cannot
 *      turn into a table scan.
 *   3. Transaction access, so services can compose repositories atomically.
 *
 * Subclasses use the concrete delegate directly and keep full Prisma typing.
 */
export abstract class BaseRepository {
  protected readonly db = prisma;

  /**
   * Adds the soft-delete predicate to a `where` clause.
   * Use `includeDeleted: true` only for admin restore flows and audit views.
   */
  protected notDeleted<TWhere extends Record<string, unknown>>(
    where: TWhere = {} as TWhere,
    includeDeleted = false,
  ): TWhere & { deletedAt?: null } {
    return includeDeleted ? where : { ...where, deletedAt: null };
  }

  /** Clamps caller-supplied paging into a range the database can serve cheaply. */
  protected toSkipTake(request?: Partial<OffsetPageRequest>): {
    skip: number;
    take: number;
    page: number;
    pageSize: number;
  } {
    const pageSize = Math.min(
      MAX_PAGE_SIZE,
      Math.max(1, Math.trunc(request?.pageSize ?? DEFAULT_PAGE_SIZE)),
    );
    const page = Math.max(1, Math.trunc(request?.page ?? 1));

    return { skip: (page - 1) * pageSize, take: pageSize, page, pageSize };
  }

  /**
   * Runs `work` inside a transaction. Services use this to keep an operation
   * and its audit log atomic — an approval that succeeds without its audit row
   * is a compliance defect, not a minor inconsistency.
   */
  protected transaction<T>(work: (tx: PrismaTransaction) => Promise<T>): Promise<T> {
    return this.db.$transaction(work);
  }
}

/** The client shape available inside `$transaction` — no nested transactions. */
export type PrismaTransaction = Omit<
  typeof prisma,
  "$connect" | "$disconnect" | "$on" | "$transaction" | "$use" | "$extends"
>;
