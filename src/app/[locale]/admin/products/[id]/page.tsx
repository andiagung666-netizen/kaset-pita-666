import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { adminSaveProductTracksAction } from "@/features/admin/actions";
import { formatCurrency } from "@/lib/currency";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;
  const product = SAMPLE_CASSETTES.find((p) => p.id === id);
  if (!product) notFound();

  const defaultTrackText = (product.tracks ?? [])
    .map(
      (tr) =>
        `${tr.side} | ${tr.trackNumber} | ${tr.title}${tr.duration ? ` | ${tr.duration}` : ""}`
    )
    .join("\n");

  return (
    <div className="space-y-6">
      <div className="space-y-3 border border-secondary bg-surface p-6 text-xs">
        <h1 className="text-xl font-black uppercase text-ivory">
          {product.artistName} — {product.albumTitle}
        </h1>
        <p className="font-mono text-muted">
          SKU: {product.sku} · Base Price:{" "}
          {formatCurrency(product.sellingPriceIdr, "IDR")}
        </p>
        <p className="text-muted">
          Grades: Shell {product.condition.cassetteGrade} / Tape{" "}
          {product.condition.tapeGrade} / J-Card {product.condition.jcardGrade}{" "}
          / Case {product.condition.caseGrade}
        </p>
        <p className="text-muted">
          Playback: {product.condition.playbackTestStatus} —{" "}
          {product.condition.playbackTestNotesEn}
        </p>
      </div>

      <form
        action={async (fd) => {
          "use server";
          await adminSaveProductTracksAction(fd);
        }}
        className="space-y-4 border border-secondary bg-surface p-6"
      >
        <input type="hidden" name="productId" value={product.id} />
        <div>
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory">
            Manage Album Tracklist (Side A / Side B)
          </h2>
          <p className="mt-1 text-xs text-muted">
            Format per line: Side (A/B) | Track# | Song Title | Optional
            Duration | Optional Audio URL
          </p>
        </div>
        <textarea
          name="tracklistText"
          defaultValue={defaultTrackText}
          rows={10}
          placeholder={"A | 1 | Song Title | 03:45\nB | 1 | Song Title | 04:10"}
          className="w-full border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory"
        />
        <button
          type="submit"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Save Tracklist
        </button>
      </form>
    </div>
  );
}
