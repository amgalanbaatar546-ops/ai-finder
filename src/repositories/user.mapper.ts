import type { Prisma, User } from "@prisma/client";

import type {
  AdminUserDto,
  UserDto,
  UserPreferencesDto,
  UserSummaryDto,
} from "@/types/dto/user.dto";

/**
 * Row → DTO mappers.
 *
 * Kept separate from the repository so they can be unit-tested without a
 * database, and so a service that already holds a row can map it without going
 * back through data access.
 */

export function toUserDto(user: User): UserDto {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    phone: user.phone,
    role: user.role,
    status: user.status,
    membershipTier: user.membershipTier,
    membershipExpiresAt: user.membershipExpiresAt,
    locale: user.locale,
    preferredCurrency: user.preferredCurrency,
    // Exposed as a boolean: the exact verification timestamp is operational
    // detail with no use in the UI.
    emailVerified: user.emailVerified !== null,
    createdAt: user.createdAt,
  };
}

export function toUserSummaryDto(
  user: Pick<User, "id" | "name" | "email" | "image">,
): UserSummaryDto {
  return { id: user.id, name: user.name, email: user.email, image: user.image };
}

export function toUserPreferencesDto(user: User): UserPreferencesDto {
  return {
    marketingOptIn: user.marketingOptIn,
    notifyByEmail: user.notifyByEmail,
    notifyInApp: user.notifyInApp,
    notifyByPush: user.notifyByPush,
    locale: user.locale,
    preferredCurrency: user.preferredCurrency,
  };
}

type UserWithOrderCount = Prisma.UserGetPayload<{
  include: { _count: { select: { orders: true } } };
}>;

export function toAdminUserDto(user: UserWithOrderCount): AdminUserDto {
  return {
    ...toUserDto(user),
    lastLoginAt: user.lastLoginAt,
    orderCount: user._count.orders,
    deletedAt: user.deletedAt,
  };
}
