"use server";

import { revalidatePath } from "next/cache";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { isAdminRole } from "@/lib/auth/roles";
import { getServerEnv } from "@/lib/env";
import {
  getAuthorizedOrder,
  processOrderPaymentOutcome,
} from "@/features/orders/service";
import type { PaymentEventOutcome } from "@/features/payments/adapter";

export async function simulateSandboxPaymentAction(formData: FormData) {
  const serverEnv = getServerEnv();
  if (serverEnv.PAYMENT_GATEWAY_PROVIDER !== "sandbox") {
    return;
  }

  const sessionUser = await getCurrentSessionUser();
  const isLocalDev = process.env.NODE_ENV !== "production";
  const isAdmin = Boolean(sessionUser && isAdminRole(sessionUser.role));

  // Never allow customers or guests to self-mark orders as paid in production
  if (!isLocalDev && !isAdmin) {
    return;
  }

  const orderNumber = String(formData.get("orderNumber") ?? "");
  const guestToken = String(formData.get("guestToken") ?? "");
  const outcome = String(formData.get("outcome") ?? "") as PaymentEventOutcome;

  if (!["paid", "failed", "expired"].includes(outcome)) {
    return;
  }

  const authorized = getAuthorizedOrder({
    orderNumber,
    userId: sessionUser?.userId ?? null,
    guestToken: guestToken || null,
  });

  if (!authorized && !isAdmin) {
    return;
  }

  processOrderPaymentOutcome({
    provider: "sandbox",
    eventId: `sbx-${orderNumber}-${outcome}`,
    orderNumber,
    outcome,
  });

  revalidatePath(`/order/${orderNumber}`);
}
