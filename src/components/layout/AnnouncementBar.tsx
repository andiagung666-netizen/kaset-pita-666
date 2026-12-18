import { getTranslations } from "next-intl/server";

export async function AnnouncementBar() {
  const t = await getTranslations("announcement");

  return (
    <div className="w-full border-b border-neon/25 bg-primary px-4 py-2 text-center text-[11px] font-semibold tracking-[0.06em] text-ivory sm:text-xs">
      <p className="mx-auto max-w-7xl truncate">{t("text")}</p>
    </div>
  );
}
