import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { INITIAL_GENRES } from "@/config/store";

export default async function AdminGenresPage({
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
      <h1 className="text-2xl font-black uppercase text-ivory">Genres</h1>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {INITIAL_GENRES.map((g) => (
          <li
            key={g.slug}
            className="border border-secondary bg-surface p-4 font-mono text-xs text-ivory"
          >
            {g.label} ({g.slug})
          </li>
        ))}
      </ul>
    </div>
  );
}
