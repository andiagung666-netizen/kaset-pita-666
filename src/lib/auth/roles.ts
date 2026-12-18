export const APP_ROLES = ["owner", "admin", "customer", "guest"] as const;
export type AppRole = (typeof APP_ROLES)[number];

export function normalizeRole(value: unknown): AppRole {
  if (value === "owner" || value === "admin" || value === "customer") {
    return value;
  }
  return "guest";
}

export function isAdminRole(role: AppRole): boolean {
  return role === "owner" || role === "admin";
}

export function isOwnerRole(role: AppRole): boolean {
  return role === "owner";
}

export function isAuthenticatedRole(role: AppRole): boolean {
  return role !== "guest";
}
