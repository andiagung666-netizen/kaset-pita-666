"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  adminUpdateOrderAction,
  type AdminActionResult,
} from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function AdminOrderUpdateForm() {
  const router = useRouter();
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setResult(null);
    startTransition(async () => {
      const res = await adminUpdateOrderAction(fd);
      setResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-3 border border-secondary bg-surface p-5 sm:grid-cols-2 sm:p-6"
    >
      <input
        name="orderNumber"
        placeholder="Order Number (e.g. KP666-2026-123456)"
        required
        className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
      />
      <select
        name="orderStatus"
        className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
      >
        {[
          "pending_payment",
          "paid",
          "processing",
          "shipped",
          "delivered",
          "cancelled",
          "refunded",
        ].map((st) => (
          <option key={st} value={st}>
            {st}
          </option>
        ))}
      </select>
      <input
        name="carrierName"
        placeholder="Kurir (JNE / DHL / Pos Indonesia)"
        className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
      />
      <input
        name="trackingNumber"
        placeholder="Nomor Resi Pengiriman"
        className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
      />

      {result ? (
        <div className="sm:col-span-2">
          {result.ok ? (
            <SuccessBanner message={result.message} />
          ) : (
            <ErrorState title="Update Order Gagal" description={result.message} />
          )}
        </div>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={isPending}
        className="min-h-[44px] sm:col-span-2"
      >
        {isPending ? "Memperbarui..." : "Update Order & Log Audit"}
      </Button>
    </form>
  );
}
