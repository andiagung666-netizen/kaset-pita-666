import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminPageSession } from "@/lib/auth/guards";
import { getCatalogProducts } from "@/features/catalog/queries";
import { formatCurrency } from "@/lib/currency";
import { AdminTracklistForm } from "@/components/admin/AdminTracklistForm";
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

  const products = await getCatalogProducts();
  const product = products.find((p) => p.id === id);
  if (!product) notFound();

  const defaultTrackText = (product.tracks ?? [])
    .map(
      (tr) =>
        `${tr.side} | ${tr.trackNumber} | ${tr.title}${tr.duration ? ` | ${tr.duration}` : ""}${tr.previewAudioUrl ? ` | ${tr.previewAudioUrl}` : ""}`
    )
    .join("\n");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/products"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          ← Back to Products
        </Link>
        <Link
          href={`/product/${product.slug}`}
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          View Live Page →
        </Link>
      </div>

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

      <AdminTracklistForm
        productId={product.id}
        defaultTrackText={defaultTrackText}
      />
    </div>
  );
}
