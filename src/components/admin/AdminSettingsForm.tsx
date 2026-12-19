"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  adminUpdateSettingsAction,
  type AdminActionResult,
} from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export interface StoreSettingsInitial {
  storeName: string;
  reservationTimeoutMinutes: number;
  announcementId: string;
  announcementEn: string;
  whatsappNumber: string;
}

export function AdminSettingsForm({
  initial,
}: {
  initial: StoreSettingsInitial;
}) {
  const router = useRouter();
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setResult(null);
    startTransition(async () => {
      const res = await adminUpdateSettingsAction(fd);
      setResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 border border-secondary bg-surface p-5 sm:p-6"
    >
      <div>
        <label className="block font-mono text-xs uppercase text-muted">
          Store Name
        </label>
        <input
          name="storeName"
          defaultValue={initial.storeName}
          required
          className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Reservation Timeout (Minutes)
          </label>
          <input
            name="reservationTimeoutMinutes"
            type="number"
            min={5}
            max={60}
            defaultValue={initial.reservationTimeoutMinutes}
            required
            className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
          />
        </div>

        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            WhatsApp Store Number
          </label>
          <input
            name="whatsappNumber"
            defaultValue={initial.whatsappNumber}
            placeholder="+6281234567890"
            className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
          />
        </div>
      </div>

      <div>
        <label className="block font-mono text-xs uppercase text-muted">
          Announcement Bar (ID)
        </label>
        <input
          name="announcementId"
          defaultValue={initial.announcementId}
          className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
      </div>

      <div>
        <label className="block font-mono text-xs uppercase text-muted">
          Announcement Bar (EN)
        </label>
        <input
          name="announcementEn"
          defaultValue={initial.announcementEn}
          className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
      </div>

      {result ? (
        result.ok ? (
          <SuccessBanner message={result.message} />
        ) : (
          <ErrorState title="Gagal Menyimpan Pengaturan" description={result.message} />
        )
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={isPending}
        className="min-h-[44px]"
      >
        {isPending ? "Menyimpan..." : "Save Settings"}
      </Button>
    </form>
  );
}
