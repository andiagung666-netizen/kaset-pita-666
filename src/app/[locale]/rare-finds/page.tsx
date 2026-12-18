import { getTranslations, setRequestLocale } from "next-intl/server";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { PhasePreviewPage } from "@/components/layout/PhasePreviewPage";
import { ProductCard } from "@/components/home/ProductCard";

export default async function RareFindsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages");
  const items = SAMPLE_CASSETTES.filter((p) => p.isRareFind);

  return (
    <PhasePreviewPage
      title={t("rareFindsTitle")}
      description={t("rareFindsDescription")}
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </PhasePreviewPage>
  );
}
