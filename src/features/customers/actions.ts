"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { requireAuthenticatedUser } from "@/lib/auth/guards";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  addressSchema,
  loginSchema,
  profileUpdateSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validation/auth";
import { getPublicEnv } from "@/lib/env";

export interface ActionResult {
  ok: boolean;
  message: string;
  signedIn?: boolean;
}

async function getActionClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("cf-connecting-ip")?.trim() ||
    h.get("x-real-ip")?.trim() ||
    "direct"
  );
}

export async function loginAction(formData: FormData): Promise<ActionResult> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const ip = await getActionClientIp();
  const rlIp = checkRateLimit(`auth:login:ip:${ip}`, 15, 5 * 60_000);
  const rlEmail = checkRateLimit(
    `auth:login:email:${parsed.data.email.toLowerCase()}`,
    10,
    5 * 60_000
  );
  if (!rlIp.allowed || !rlEmail.allowed) {
    return {
      ok: false,
      message: "Too many sign-in attempts. Please wait a few minutes and try again.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Supabase Auth is not configured in .env.local yet.",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const { error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password: parsed.data.password,
  });

  if (error) {
    const errMsg = (error.message || "").toLowerCase();
    if (errMsg.includes("email not confirmed")) {
      return {
        ok: false,
        message:
          "Email belum diverifikasi. Cek kotak masuk atau folder Spam email Anda lalu klik tautan konfirmasi.",
      };
    }
    if (errMsg.includes("rate limit") || error.status === 429) {
      return {
        ok: false,
        message: "Terlalu banyak percobaan login. Tunggu beberapa menit lalu coba lagi.",
      };
    }
    return {
      ok: false,
      message: "Email atau kata sandi salah. Periksa kembali lalu coba lagi.",
    };
  }

  revalidatePath("/");
  return { ok: true, signedIn: true, message: "Signed in successfully." };
}

export async function registerAction(formData: FormData): Promise<ActionResult> {
  const parsed = registerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const ip = await getActionClientIp();
  const rl = checkRateLimit(`auth:register:ip:${ip}`, 5, 10 * 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Too many registration attempts. Please try again later.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Supabase Auth is not configured in .env.local yet.",
    };
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "")}/login`,
      data: {
        full_name: parsed.data.fullName,
      },
    },
  });

  if (error) {
    const errMsg = (error.message || "").toLowerCase();
    const errCode = (error.code || "").toLowerCase();

    if (
      errCode === "user_already_exists" ||
      errMsg.includes("already registered") ||
      errMsg.includes("already exists")
    ) {
      return {
        ok: false,
        message: "Email ini sudah terdaftar. Silakan masuk di halaman Login.",
      };
    }

    if (
      errCode === "over_email_send_rate_limit" ||
      errMsg.includes("rate limit") ||
      error.status === 429
    ) {
      return {
        ok: false,
        message:
          "Batas pengiriman email verifikasi tercapai. Tunggu beberapa menit lalu coba lagi.",
      };
    }

    if (errMsg.includes("database error saving new user")) {
      return {
        ok: false,
        message:
          "Database Supabase menolak trigger pendaftaran (izin handle_new_user). Jalankan SQL migrasi 0009 di Supabase SQL Editor.",
      };
    }

    if (errMsg.includes("password")) {
      return {
        ok: false,
        message: "Kata sandi minimal 8 karakter dengan kombinasi huruf dan angka.",
      };
    }

    return {
      ok: false,
      message: error.message || "Gagal membuat akun. Periksa kembali data Anda.",
    };
  }

  if (data.session) {
    revalidatePath("/");
    return {
      ok: true,
      signedIn: true,
      message: "Akun berhasil dibuat! Mengalihkan ke halaman akun...",
    };
  }

  return {
    ok: true,
    signedIn: false,
    message:
      "Akun berhasil dibuat! Silakan cek kotak masuk / Spam email Anda untuk konfirmasi sebelum login.",
  };
}

export async function resetPasswordAction(
  formData: FormData
): Promise<ActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid email" };
  }

  const ip = await getActionClientIp();
  const rl = checkRateLimit(
    `auth:reset:${ip}:${parsed.data.email.toLowerCase()}`,
    5,
    10 * 60_000
  );
  if (!rl.allowed) {
    return {
      ok: false,
      message: "Too many password reset requests. Please try again later.",
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      message: "Supabase Auth is not configured in .env.local yet.",
    };
  }

  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${NEXT_PUBLIC_SITE_URL}/account/profile`,
  });

  // Always return neutral confirmation to prevent account enumeration
  return {
    ok: true,
    message: "If an account exists for that email, a reset link has been sent.",
  };
}

export async function logoutAction(): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();
  if (supabase) {
    await supabase.auth.signOut();
  }
  revalidatePath("/");
  return { ok: true, message: "Signed out." };
}

export async function updateProfileAction(
  formData: FormData
): Promise<ActionResult> {
  const parsed = profileUpdateSchema.safeParse({
    fullName: formData.get("fullName"),
    phone: formData.get("phone"),
    preferredLocale: formData.get("preferredLocale") || "id",
    preferredCurrency: formData.get("preferredCurrency") || "IDR",
    newsletterSubscribed: formData.get("newsletterSubscribed") === "on",
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const ctx = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: parsed.data.phone,
      preferred_locale: parsed.data.preferredLocale,
      preferred_currency: parsed.data.preferredCurrency,
      newsletter_subscribed: parsed.data.newsletterSubscribed,
      updated_at: new Date().toISOString(),
    })
    .eq("id", ctx.userId);

  if (error) {
    return { ok: false, message: "Failed to update profile." };
  }

  revalidatePath("/account/profile");
  return { ok: true, message: "Profile updated." };
}

export async function upsertAddressAction(
  formData: FormData
): Promise<ActionResult> {
  const parsed = addressSchema.safeParse({
    id: formData.get("id") || undefined,
    label: formData.get("label") || "Home",
    recipientName: formData.get("recipientName"),
    phone: formData.get("phone"),
    addressLine1: formData.get("addressLine1"),
    addressLine2: formData.get("addressLine2"),
    city: formData.get("city"),
    stateProvince: formData.get("stateProvince"),
    postalCode: formData.get("postalCode"),
    countryCode: formData.get("countryCode"),
    isDefault: formData.get("isDefault") === "on",
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid address" };
  }

  const ctx = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  if (parsed.data.isDefault) {
    await supabase
      .from("addresses")
      .update({ is_default: false })
      .eq("user_id", ctx.userId);
  }

  const payload = {
    user_id: ctx.userId,
    label: parsed.data.label,
    recipient_name: parsed.data.recipientName,
    phone: parsed.data.phone,
    address_line1: parsed.data.addressLine1,
    address_line2: parsed.data.addressLine2,
    city: parsed.data.city,
    state_province: parsed.data.stateProvince,
    postal_code: parsed.data.postalCode,
    country_code: parsed.data.countryCode,
    is_default: parsed.data.isDefault,
    updated_at: new Date().toISOString(),
  };

  const { error } = parsed.data.id
    ? await supabase
        .from("addresses")
        .update(payload)
        .eq("id", parsed.data.id)
        .eq("user_id", ctx.userId)
    : await supabase.from("addresses").insert(payload);

  if (error) {
    return { ok: false, message: "Failed to save address." };
  }

  revalidatePath("/account/addresses");
  return { ok: true, message: "Address saved." };
}

const uuidSchema = z.string().uuid("Invalid address identifier.");

export async function deleteAddressAction(
  addressId: string
): Promise<ActionResult> {
  const parsedId = uuidSchema.safeParse(addressId);
  if (!parsedId.success) {
    return { ok: false, message: "Invalid address identifier." };
  }

  const ctx = await requireAuthenticatedUser();
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { ok: false, message: "Supabase is not configured." };
  }

  const { error } = await supabase
    .from("addresses")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", ctx.userId);

  if (error) {
    return { ok: false, message: "Failed to delete address." };
  }

  revalidatePath("/account/addresses");
  return { ok: true, message: "Address deleted." };
}
