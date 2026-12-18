import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { HeroSection } from "@/components/home/HeroSection";
import { GenreGridSection } from "@/components/home/GenreGridSection";
import { ProductShowcaseSection } from "@/components/home/ProductShowcaseSection";
import { RareFindsSection } from "@/components/home/RareFindsSection";
import { ListeningRoomSection } from "@/components/home/ListeningRoomSection";
import { StoreBenefitsSection } from "@/components/home/StoreBenefitsSection";
import { NewsletterSection } from "@/components/home/NewsletterSection";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  setRequestLocale(resolvedLocale);

  const tCatalog = await getTranslations("catalog");

  const featuredProducts = SAMPLE_CASSETTES.filter((p) => p.isFeatured);
  const newArrivals = SAMPLE_CASSETTES.filter((p) => p.isNewArrival);
  const rareFinds = SAMPLE_CASSETTES.filter((p) => p.isRareFind);

  return (
    <>
      <HeroSection />
      <GenreGridSection />
      <ProductShowcaseSection
        title={tCatalog("featuredTitle")}
        ctaLabel={tCatalog("featuredCta")}
        ctaHref="/shop"
        products={featuredProducts}
        bannerNote={tCatalog("previewBanner")}
      />
      <ProductShowcaseSection
        title={tCatalog("newArrivalsTitle")}
        ctaLabel={tCatalog("newArrivalsCta")}
        ctaHref="/new-arrivals"
        products={newArrivals}
      />
      <RareFindsSection products={rareFinds} />
      <ListeningRoomSection />
      <StoreBenefitsSection />
      <NewsletterSection />
    </>
  );
}
