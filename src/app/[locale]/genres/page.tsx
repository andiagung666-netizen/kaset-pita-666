import { getTranslations, setRequestLocale } from "next-intl/server";
import { INITIAL_GENRES } from "@/config/store";
import { PhasePreviewPage } from "@/components/layout/PhasePreviewPage";
import { Link } from "@/i18n/navigation";

export default async function GenresPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages");

  return (
    <PhasePreviewPage
      title={t("genresTitle")}
      description={t("genresDescription")}
    >
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {INITIAL_GENRES.map((genre) => (
          <Link
            key={genre.slug}
            href={`/shop?genre=${genre.slug}`}
            className="border border-secondary bg-surface-elevated p-5 font-mono text-sm font-bold uppercase tracking-[0.1em] text-ivory transition-colors hover:border-primary hover:text-neon"
          >
            {genre.label}
          </Link>
        ))}
      </div>
    </PhasePreviewPage>
  );
}
