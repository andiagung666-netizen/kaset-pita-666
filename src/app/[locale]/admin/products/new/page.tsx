import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { INITIAL_GENRES, PRODUCT_CATEGORIES } from "@/config/store";
import { CASSETTE_GRADES, PLAYBACK_TEST_STATUSES } from "@/features/catalog/types";
import { adminCreateProductAction } from "@/features/admin/actions";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminNewProductPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        New Secondhand Cassette
      </h1>
      <form
        action={async (fd) => {
          "use server";
          await adminCreateProductAction(fd);
        }}
        className="grid grid-cols-1 gap-4 border border-secondary bg-surface p-6 sm:grid-cols-2"
      >
        <input
          name="sku"
          placeholder="SKU (e.g. KP666-RCK-011)"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="slug"
          placeholder="Slug (e.g. metallica-black-album)"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="artistName"
          placeholder="Artist Name"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="albumTitle"
          placeholder="Album Title"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <select
          name="genreSlug"
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        >
          {INITIAL_GENRES.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.label}
            </option>
          ))}
        </select>
        <select
          name="category"
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        >
          {PRODUCT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <input
          name="sellingPriceIdr"
          type="number"
          min={1000}
          placeholder="Price (IDR)"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="stockQuantity"
          type="number"
          min={0}
          defaultValue={1}
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        {(["cassetteGrade", "tapeGrade", "jcardGrade", "caseGrade"] as const).map(
          (field) => (
            <select
              key={field}
              name={field}
              defaultValue="VG+"
              className="border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory"
            >
              {CASSETTE_GRADES.map((g) => (
                <option key={g} value={g}>
                  {field}: {g}
                </option>
              ))}
            </select>
          )
        )}
        <select
          name="playbackTestStatus"
          className="border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory sm:col-span-2"
        >
          {PLAYBACK_TEST_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <textarea
          name="playbackTestNotes"
          placeholder="Playback Test Notes"
          rows={2}
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory sm:col-span-2"
        />
        <textarea
          name="physicalDefects"
          placeholder="Physical Defects (be transparent)"
          rows={2}
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory sm:col-span-2"
        />
        <div className="sm:col-span-2">
          <label className="mb-1 block font-mono text-[11px] uppercase text-muted">
            Tracklist (Side | Track# | Song Title | Duration — one per line)
          </label>
          <textarea
            name="tracklistText"
            placeholder={"A | 1 | Song Title One | 03:45\nB | 1 | Song Title Two | 04:12"}
            rows={5}
            className="w-full border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory"
          />
        </div>
        <button
          type="submit"
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "sm:col-span-2",
          })}
        >
          Create Cassette Listing
        </button>
      </form>
    </div>
  );
}
