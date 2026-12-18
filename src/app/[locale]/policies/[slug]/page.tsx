import { setRequestLocale } from "next-intl/server";
import { PhasePreviewPage } from "@/components/layout/PhasePreviewPage";

export default async function PolicyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  return (
    <PhasePreviewPage
      title={slug.replace(/-/g, " ").toUpperCase()}
      description="Policy documentation and grading standards will be published from CMS/database in Phase 2–5."
    />
  );
}
