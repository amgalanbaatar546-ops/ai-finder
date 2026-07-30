import { UserRole } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  hasAnyPermission,
  hasPermission,
  isStaffRole,
  Permission,
  ROLE_PERMISSIONS,
} from "@/lib/auth/permissions";

/**
 * Authorisation tests.
 *
 * These assert the *negative* cases as hard as the positive ones. A permission
 * table that grants correctly but also over-grants passes a naive test suite
 * and fails in production as a privilege-escalation bug — so every role is
 * checked for what it must NOT be able to do.
 */
describe("permissions", () => {
  describe("customer", () => {
    it("can act on its own orders", () => {
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_CREATE)).toBe(true);
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_VIEW_OWN)).toBe(true);
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_CANCEL_OWN)).toBe(true);
    });

    it("cannot reach any other customer's data", () => {
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_VIEW_ANY)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.USER_VIEW_ANY)).toBe(false);
    });

    it("cannot perform operational or administrative actions", () => {
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_APPROVE)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_PURCHASE)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.ORDER_REFUND)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.USER_ASSIGN_ROLE)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.SETTING_MANAGE)).toBe(false);
      expect(hasPermission(UserRole.CUSTOMER, Permission.AUDIT_VIEW)).toBe(false);
    });
  });

  describe("staff", () => {
    it("can run the order pipeline", () => {
      expect(hasPermission(UserRole.STAFF, Permission.ORDER_VIEW_ANY)).toBe(true);
      expect(hasPermission(UserRole.STAFF, Permission.ORDER_APPROVE)).toBe(true);
      expect(hasPermission(UserRole.STAFF, Permission.ORDER_PURCHASE)).toBe(true);
      expect(hasPermission(UserRole.STAFF, Permission.ORDER_UPDATE_STATUS)).toBe(true);
    });

    it("cannot move money or change who holds power", () => {
      // The separation that matters most: an operator can spend against an
      // approved order but cannot issue a refund, grant themselves ADMIN, or
      // rewrite platform settings.
      expect(hasPermission(UserRole.STAFF, Permission.ORDER_REFUND)).toBe(false);
      expect(hasPermission(UserRole.STAFF, Permission.USER_ASSIGN_ROLE)).toBe(false);
      expect(hasPermission(UserRole.STAFF, Permission.SETTING_MANAGE)).toBe(false);
      expect(hasPermission(UserRole.STAFF, Permission.COUPON_MANAGE)).toBe(false);
      expect(hasPermission(UserRole.STAFF, Permission.AUDIT_VIEW)).toBe(false);
    });
  });

  describe("admin", () => {
    it("holds every defined permission", () => {
      for (const permission of Object.values(Permission)) {
        expect(hasPermission(UserRole.ADMIN, permission)).toBe(true);
      }
    });
  });

  describe("hierarchy", () => {
    it("keeps each role a superset of the one below it", () => {
      for (const permission of ROLE_PERMISSIONS[UserRole.CUSTOMER]) {
        expect(hasPermission(UserRole.STAFF, permission)).toBe(true);
      }
      for (const permission of ROLE_PERMISSIONS[UserRole.STAFF]) {
        expect(hasPermission(UserRole.ADMIN, permission)).toBe(true);
      }
    });

    it("grants no role a permission that is not in the table", () => {
      const known = new Set<string>(Object.values(Permission));
      for (const role of Object.values(UserRole)) {
        for (const permission of ROLE_PERMISSIONS[role]) {
          expect(known.has(permission)).toBe(true);
        }
      }
    });
  });

  describe("helpers", () => {
    it("hasAnyPermission requires only one match", () => {
      expect(
        hasAnyPermission(UserRole.CUSTOMER, [Permission.ORDER_REFUND, Permission.ORDER_CREATE]),
      ).toBe(true);
      expect(
        hasAnyPermission(UserRole.CUSTOMER, [Permission.ORDER_REFUND, Permission.AUDIT_VIEW]),
      ).toBe(false);
    });

    it("isStaffRole covers staff and admin only", () => {
      expect(isStaffRole(UserRole.STAFF)).toBe(true);
      expect(isStaffRole(UserRole.ADMIN)).toBe(true);
      expect(isStaffRole(UserRole.CUSTOMER)).toBe(false);
    });
  });
});
