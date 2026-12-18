import { describe, expect, it } from "vitest";
import {
  isAdminRole,
  isAuthenticatedRole,
  isOwnerRole,
  normalizeRole,
} from "./roles";

describe("RBAC role normalization and guards", () => {
  it("defaults unknown or forged role strings to guest (deny-by-default)", () => {
    expect(normalizeRole("superadmin")).toBe("guest");
    expect(normalizeRole(null)).toBe("guest");
    expect(normalizeRole(undefined)).toBe("guest");
    expect(normalizeRole("")).toBe("guest");
  });

  it("distinguishes owner, admin, customer, and guest privileges", () => {
    expect(isOwnerRole("owner")).toBe(true);
    expect(isOwnerRole("admin")).toBe(false);
    expect(isAdminRole("owner")).toBe(true);
    expect(isAdminRole("admin")).toBe(true);
    expect(isAdminRole("customer")).toBe(false);
    expect(isAdminRole("guest")).toBe(false);
    expect(isAuthenticatedRole("customer")).toBe(true);
    expect(isAuthenticatedRole("guest")).toBe(false);
  });
});
