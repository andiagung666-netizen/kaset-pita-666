"use client";

import { useState, useTransition, type FormEvent } from "react";
import { useRouter } from "@/i18n/navigation";
import {
  deleteAddressAction,
  upsertAddressAction,
  type ActionResult,
} from "@/features/customers/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export interface SavedAddressItem {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  address_line1: string;
  city: string;
  state_province: string;
  postal_code: string;
  country_code: string;
  is_default: boolean;
}

export function AddressesManager({
  addresses,
}: {
  addresses: SavedAddressItem[];
}) {
  const router = useRouter();
  const [result, setResult] = useState<ActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSave = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const fd = new FormData(formEl);
    setResult(null);
    startTransition(async () => {
      const res = await upsertAddressAction(fd);
      setResult(res);
      if (res.ok) {
        formEl.reset();
        router.refresh();
      }
    });
  };

  const handleDelete = (id: string) => {
    setResult(null);
    startTransition(async () => {
      const res = await deleteAddressAction(id);
      setResult(res);
      if (res.ok) {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {result ? (
        result.ok ? (
          <SuccessBanner message={result.message} />
        ) : (
          <ErrorState title="Alamat" description={result.message} />
        )
      ) : null}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {addresses.map((addr) => (
          <div
            key={addr.id}
            className="border border-secondary bg-surface p-4 text-xs"
          >
            <p className="font-mono font-bold uppercase text-neon">
              {addr.label} {addr.is_default ? "· DEFAULT" : ""}
            </p>
            <p className="mt-1 font-bold text-ivory">{addr.recipient_name}</p>
            <p className="text-muted">{addr.phone}</p>
            <p className="text-muted">{addr.address_line1}</p>
            <p className="text-muted">
              {addr.city}, {addr.state_province} {addr.postal_code} (
              {addr.country_code})
            </p>
            <button
              type="button"
              disabled={isPending}
              onClick={() => handleDelete(addr.id)}
              className="mt-3 font-mono text-[10px] uppercase text-muted hover:text-neon cursor-pointer"
            >
              Delete
            </button>
          </div>
        ))}
      </div>

      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 gap-3 border border-secondary bg-surface p-5 sm:grid-cols-2 sm:p-6"
      >
        <input
          name="label"
          placeholder="Label (Home / Studio)"
          defaultValue="Home"
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
        <input
          name="recipientName"
          placeholder="Recipient Name"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
        <input
          name="phone"
          placeholder="Phone"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
        <input
          name="countryCode"
          placeholder="Country ISO (ID, US, JP)"
          defaultValue="ID"
          maxLength={2}
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base uppercase text-ivory sm:text-xs"
        />
        <input
          name="addressLine1"
          placeholder="Street Address"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:col-span-2 sm:text-xs"
        />
        <input
          name="city"
          placeholder="City"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
        <input
          name="stateProvince"
          placeholder="Province / State"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
        />
        <input
          name="postalCode"
          placeholder="Postal Code"
          required
          className="min-h-[44px] border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
        />
        <label className="flex items-center gap-2 text-xs text-ivory sm:col-span-2 cursor-pointer">
          <input type="checkbox" name="isDefault" />
          Jadikan alamat utama (Default)
        </label>
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={isPending}
          className="min-h-[44px] sm:col-span-2"
        >
          {isPending ? "Menyimpan..." : "Save Address"}
        </Button>
      </form>
    </div>
  );
}
