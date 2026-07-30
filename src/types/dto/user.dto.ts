import type { Locale, MembershipTier, UserRole, UserStatus } from "@prisma/client";

/**
 * User DTOs.
 *
 * Prisma models are database rows, not API responses. Returning a row straight
 * to a client component ships every column ever added to that table — including
 * `lastLoginIpHash` and, later, anything a migration introduces. A DTO is an
 * explicit allow-list, so a new column is invisible until somebody decides it
 * should be public.
 */

/** Safe to send to any authenticated client. */
export interface UserDto {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  phone: string | null;
  role: UserRole;
  status: UserStatus;
  membershipTier: MembershipTier;
  membershipExpiresAt: Date | null;
  locale: Locale;
  preferredCurrency: string;
  emailVerified: boolean;
  createdAt: Date;
}

/** Notification preferences, edited on the settings page. */
export interface UserPreferencesDto {
  marketingOptIn: boolean;
  notifyByEmail: boolean;
  notifyInApp: boolean;
  notifyByPush: boolean;
  locale: Locale;
  preferredCurrency: string;
}

/** Admin list row — adds operational fields a customer must never receive. */
export interface AdminUserDto extends UserDto {
  lastLoginAt: Date | null;
  orderCount: number;
  deletedAt: Date | null;
}

/** Minimal identity embedded in other DTOs (order handler, ticket assignee). */
export interface UserSummaryDto {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
}
