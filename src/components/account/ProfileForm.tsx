"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  updateProfileAction,
  type ActionResult,
} from "@/features/customers/actions";
import { SUPPORTED_CURRENCIES } from "@/lib/currency";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export interface ProfileInitial {
  fullName: string;
  phone: string;
  preferredLocale: "id" | "en";
  preferredCurrency: "IDR" | "USD" | "EUR" | "SGD" | "JPY";
  newsletterSubscribed: boolean;
}

export function ProfileForm({ initial }: { initial: ProfileInitial }) {
  const router = useRouter();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setResult(null);
    startTransition(async () => {
      const res = await updateProfileAction(fd);
      setResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-6 space-y-4 border border-secondary bg-surface p-5 sm:p-6"
    >
      <div>
        <label className="block font-mono text-xs uppercase text-muted">
          Full Name
        </label>
        <input
          name="fullName"
          defaultValue={initial.fullName}
          required
          minLength={2}
          className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
        />
      </div>

      <div>
        <label className="block font-mono text-xs uppercase text-muted">
          Phone / WhatsApp
        </label>
        <input
          name="phone"
          defaultValue={initial.phone}
          placeholder="+6281234567890"
          className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Preferred Language
          </label>
          <select
            name="preferredLocale"
            defaultValue={initial.preferredLocale}
            className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
          >
            <option value="id">Indonesian (ID)</option>
            <option value="en">English (EN)</option>
          </select>
        </div>

        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Preferred Display Currency
          </label>
          <select
            name="preferredCurrency"
            defaultValue={initial.preferredCurrency}
            className="mt-1 min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
          >
            {SUPPORTED_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2.5 pt-1 text-xs text-ivory cursor-pointer">
        <input
          type="checkbox"
          name="newsletterSubscribed"
          defaultChecked={initial.newsletterSubscribed}
        />
        Berlangganan newsletter katalog terbaru & rilisan langka
      </label>

      {result ? (
        result.ok ? (
          <SuccessBanner message={result.message} />
        ) : (
          <ErrorState title="Gagal Menyimpan Profil" description={result.message} />
        )
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="md"
        disabled={isPending}
        className="min-h-[44px]"
      >
        {isPending ? "Menyimpan..." : "Save Profile"}
      </Button>
    </form>
  );
}
