import { UserRole } from "@prisma/client";

/**
 * Role-based access control.
 *
 * Code asks "may this actor do X?", never "is this actor an admin?". The
 * difference matters the first time a fourth role appears — a `role === ADMIN`
 * check scattered across forty files has to be found and re-reasoned, whereas a
 * permission table is one edit.
 *
 * Roles are hierarchical here only because the business genuinely is: every
 * STAFF capability is also an ADMIN capability. Where that stops being true,
 * the map below diverges rather than the hierarchy being bent.
 */
export const Permission = {
  // Customer surface
  ORDER_CREATE: "order:create",
  ORDER_VIEW_OWN: "order:view:own",
  ORDER_CANCEL_OWN: "order:cancel:own",
  SEARCH_CREATE: "search:create",
  WISHLIST_MANAGE: "wishlist:manage",

  // Operations
  ORDER_VIEW_ANY: "order:view:any",
  ORDER_APPROVE: "order:approve",
  ORDER_REJECT: "order:reject",
  ORDER_PURCHASE: "order:purchase",
  ORDER_UPDATE_STATUS: "order:update-status",
  ORDER_REFUND: "order:refund",
  TICKET_MANAGE: "ticket:manage",
  USER_VIEW_ANY: "user:view:any",

  // Administration
  USER_MANAGE: "user:manage",
  USER_ASSIGN_ROLE: "user:assign-role",
  COUPON_MANAGE: "coupon:manage",
  MARKETPLACE_MANAGE: "marketplace:manage",
  SETTING_MANAGE: "setting:manage",
  ANALYTICS_VIEW: "analytics:view",
  AUDIT_VIEW: "audit:view",
} as const;

export type PermissionValue = (typeof Permission)[keyof typeof Permission];

const CUSTOMER_PERMISSIONS: PermissionValue[] = [
  Permission.ORDER_CREATE,
  Permission.ORDER_VIEW_OWN,
  Permission.ORDER_CANCEL_OWN,
  Permission.SEARCH_CREATE,
  Permission.WISHLIST_MANAGE,
];

const STAFF_PERMISSIONS: PermissionValue[] = [
  ...CUSTOMER_PERMISSIONS,
  Permission.ORDER_VIEW_ANY,
  Permission.ORDER_APPROVE,
  Permission.ORDER_REJECT,
  Permission.ORDER_PURCHASE,
  Permission.ORDER_UPDATE_STATUS,
  Permission.TICKET_MANAGE,
  Permission.USER_VIEW_ANY,
  Permission.ANALYTICS_VIEW,
];

const ADMIN_PERMISSIONS: PermissionValue[] = [
  ...STAFF_PERMISSIONS,
  Permission.ORDER_REFUND,
  Permission.USER_MANAGE,
  Permission.USER_ASSIGN_ROLE,
  Permission.COUPON_MANAGE,
  Permission.MARKETPLACE_MANAGE,
  Permission.SETTING_MANAGE,
  Permission.AUDIT_VIEW,
];

export const ROLE_PERMISSIONS: Record<UserRole, readonly PermissionValue[]> = {
  [UserRole.CUSTOMER]: CUSTOMER_PERMISSIONS,
  [UserRole.STAFF]: STAFF_PERMISSIONS,
  [UserRole.ADMIN]: ADMIN_PERMISSIONS,
};

export function hasPermission(role: UserRole, permission: PermissionValue): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function hasAnyPermission(role: UserRole, permissions: PermissionValue[]): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}

/** True for STAFF and ADMIN — the coarse check the admin shell needs. */
export function isStaffRole(role: UserRole): boolean {
  return role === UserRole.STAFF || role === UserRole.ADMIN;
}
