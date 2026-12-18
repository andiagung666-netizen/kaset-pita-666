import { getTranslations } from "next-intl/server";

export async function AnnouncementBar() {
  const t = await getTranslations("announcement");

  return (
    <div className="w-full border-b border-neon/25 bg-primary px-3 py-1.5 text-center text-[10px] font-semibold leading-snug tracking-[0.04em] text-ivory sm:px-4 sm:py-2 sm:text-xs sm:tracking-[0.06em]">
      <p className="mx-auto max-w-7xl line-clamp-2 sm:truncate">{t("text")}</p>
    </div>
  );
}
