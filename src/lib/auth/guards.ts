import "server-only";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminRole, isOwnerRole, normalizeRole, type AppRole } from "./roles";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  role: AppRole;
}

/**
 * Resolves the authenticated user and authoritative role from `public.user_roles`.
 * Never trusts client-supplied role claims or `user_metadata`.
 */
export async function getCurrentSessionUser(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const roleClient = createSupabaseAdminClient() ?? supabase;
  const { data: roleRow } = await roleClient
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .maybeSingle();

  const role = normalizeRole(roleRow?.role ?? "customer");

  return {
    userId: user.id,
    email: user.email ?? "",
    role,
  };
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const ctx = await getCurrentSessionUser();
  if (!ctx) {
    throw new Error("UNAUTHORIZED");
  }
  return ctx;
}

export async function requireAdminUser(): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser();
  if (!isAdminRole(ctx.role)) {
    throw new Error("FORBIDDEN");
  }
  return ctx;
}

/**
 * Forces dynamic per-request rendering (`connection()`) and verifies admin RBAC
 * inside Server Component layouts and pages so Next.js 16 `cacheComponents`
 * never statically prerenders or leaks `/admin/*` RSC payloads.
 */
export async function getAdminPageSession(): Promise<AuthenticatedContext | null> {
  await connection();
  const ctx = await getCurrentSessionUser();
  if (!ctx || !isAdminRole(ctx.role)) {
    return null;
  }
  return ctx;
}

export async function getOwnerPageSession(): Promise<AuthenticatedContext | null> {
  const ctx = await getAdminPageSession();
  if (!ctx || !isOwnerRole(ctx.role)) {
    return null;
  }
  return ctx;
}
