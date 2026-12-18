import { getTranslations, setRequestLocale } from "next-intl/server";
import { PhasePreviewPage } from "@/components/layout/PhasePreviewPage";

export default async function EditorialPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages");
  return (
    <PhasePreviewPage
      title={t("editorialTitle")}
      description={t("editorialDescription")}
    />
  );
}
