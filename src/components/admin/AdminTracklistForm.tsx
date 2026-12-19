"use client";

import { useState, useTransition, type FormEvent } from "react";
import {
  adminSaveProductTracksAction,
  type AdminActionResult,
} from "@/features/admin/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function AdminTracklistForm({
  productId,
  defaultTrackText,
}: {
  productId: string;
  defaultTrackText: string;
}) {
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setResult(null);
    startTransition(async () => {
      const res = await adminSaveProductTracksAction(fd);
      setResult(res);
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 border border-secondary bg-surface p-5 sm:p-6"
    >
      <input type="hidden" name="productId" value={productId} />
      <div>
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory">
          Manage Album Tracklist (Side A / Side B)
        </h2>
        <p className="mt-1 text-xs text-muted">
          Format per baris: Side (A/B) | Track# | Judul Lagu | Durasi (opsional) |
          URL Audio (opsional)
        </p>
      </div>
      <textarea
        name="tracklistText"
        defaultValue={defaultTrackText}
        rows={10}
        placeholder={"A | 1 | Song Title | 03:45\nB | 1 | Song Title | 04:10"}
        className="w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
      />

      {result ? (
        result.ok ? (
          <SuccessBanner message={result.message} />
        ) : (
          <ErrorState title="Gagal Menyimpan Tracklist" description={result.message} />
        )
      ) : null}

      <Button type="submit" variant="primary" size="md" disabled={isPending}>
        {isPending ? "Menyimpan..." : "Save Tracklist"}
      </Button>
    </form>
  );
}
