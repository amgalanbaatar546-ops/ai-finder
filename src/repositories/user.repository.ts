import "server-only";

import type { Prisma, User, UserRole } from "@prisma/client";

import { BaseRepository } from "@/repositories/base.repository";
import { toAdminUserDto, toUserDto, toUserPreferencesDto } from "@/repositories/user.mapper";
import type { AdminUserDto, UserDto, UserPreferencesDto } from "@/types/dto/user.dto";
import { toOffsetPage, type OffsetPage, type OffsetPageRequest } from "@/types/pagination";

export interface AdminUserFilters {
  search?: string;
  role?: UserRole;
  includeDeleted?: boolean;
}

/**
 * Data access for users.
 *
 * Methods returning a raw `User` are for server-internal callers (auth, other
 * services) and are named `...Row` to make that explicit. Anything crossing the
 * RSC boundary returns a DTO.
 */
class UserRepository extends BaseRepository {
  findRowById(id: string, includeDeleted = false): Promise<User | null> {
    return this.db.user.findFirst({ where: this.notDeleted({ id }, includeDeleted) });
  }

  findRowByEmail(email: string): Promise<User | null> {
    return this.db.user.findFirst({
      where: this.notDeleted({ email: email.toLowerCase() }),
    });
  }

  async findById(id: string): Promise<UserDto | null> {
    const user = await this.findRowById(id);
    return user ? toUserDto(user) : null;
  }

  /**
   * Records a successful sign-in. Fire-and-forget from the auth callback: a
   * failure to write telemetry must never block a legitimate login, so callers
   * catch and log rather than propagate.
   */
  async recordLogin(id: string, ipHash: string | null): Promise<void> {
    await this.db.user.update({
      where: { id },
      data: { lastLoginAt: new Date(), lastLoginIpHash: ipHash },
    });
  }

  async updateProfile(
    id: string,
    data: Pick<Prisma.UserUpdateInput, "name" | "phone" | "image" | "locale" | "preferredCurrency">,
  ): Promise<UserDto> {
    const user = await this.db.user.update({ where: { id }, data });
    return toUserDto(user);
  }

  /**
   * Returns `UserPreferencesDto`, not `UserDto`: the caller of this method is
   * the settings form, and the fields it just wrote are the ones it needs back
   * to confirm the save. `UserDto` does not carry them.
   */
  async updatePreferences(
    id: string,
    data: Pick<
      Prisma.UserUpdateInput,
      "marketingOptIn" | "notifyByEmail" | "notifyInApp" | "notifyByPush" | "locale"
    >,
  ): Promise<UserPreferencesDto> {
    const user = await this.db.user.update({ where: { id }, data });
    return toUserPreferencesDto(user);
  }

  async findPreferences(id: string): Promise<UserPreferencesDto | null> {
    const user = await this.findRowById(id);
    return user ? toUserPreferencesDto(user) : null;
  }

  /**
   * Soft delete. The row is retained because orders reference it and Mongolian
   * tax law requires transaction records to survive an account closure; the
   * identifying columns are scrubbed so the deletion is still meaningful.
   *
   * Sessions are hard-deleted in the same transaction — a soft-deleted user
   * holding a live session would still be able to act.
   */
  async softDelete(id: string): Promise<void> {
    await this.transaction(async (tx) => {
      const anonymised = `deleted+${id}@deleted.invalid`;

      await tx.user.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          email: anonymised,
          name: null,
          phone: null,
          image: null,
          marketingOptIn: false,
          notifyByEmail: false,
          notifyInApp: false,
          notifyByPush: false,
        },
      });

      await tx.session.deleteMany({ where: { userId: id } });
      await tx.account.deleteMany({ where: { userId: id } });
    });
  }

  // ---- Admin ---------------------------------------------------------------

  async listForAdmin(
    filters: AdminUserFilters,
    page: Partial<OffsetPageRequest>,
  ): Promise<OffsetPage<AdminUserDto>> {
    const { skip, take, page: currentPage, pageSize } = this.toSkipTake(page);

    const where: Prisma.UserWhereInput = this.notDeleted(
      {
        ...(filters.role ? { role: filters.role } : {}),
        ...(filters.search
          ? {
              OR: [
                { email: { contains: filters.search, mode: "insensitive" as const } },
                { name: { contains: filters.search, mode: "insensitive" as const } },
                { phone: { contains: filters.search } },
              ],
            }
          : {}),
      },
      filters.includeDeleted,
    );

    // One round trip. Two awaits would double the latency of every admin page.
    const [rows, total] = await this.db.$transaction([
      this.db.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { orders: true } } },
      }),
      this.db.user.count({ where }),
    ]);

    return toOffsetPage(rows.map(toAdminUserDto), total, { page: currentPage, pageSize });
  }

  countByRole(role: UserRole): Promise<number> {
    return this.db.user.count({ where: this.notDeleted({ role }) });
  }

  async setRole(id: string, role: UserRole): Promise<UserDto> {
    const user = await this.db.user.update({ where: { id }, data: { role } });
    return toUserDto(user);
  }
}

export const userRepository = new UserRepository();
