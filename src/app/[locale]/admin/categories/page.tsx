import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { PRODUCT_CATEGORIES } from "@/config/store";

export default async function AdminCategoriesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-black uppercase text-ivory">Categories</h1>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {PRODUCT_CATEGORIES.map((c) => (
          <li
            key={c}
            className="border border-secondary bg-surface p-4 font-mono text-xs text-ivory"
          >
            {c}
          </li>
        ))}
      </ul>
    </div>
  );
}
