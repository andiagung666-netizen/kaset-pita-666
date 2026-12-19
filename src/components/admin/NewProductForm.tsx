"use client";

import { useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Music, Upload } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { INITIAL_GENRES, PRODUCT_CATEGORIES } from "@/config/store";
import {
  CASSETTE_GRADES,
  PLAYBACK_TEST_STATUSES,
} from "@/features/catalog/types";
import {
  adminCreateProductAction,
  type AdminActionResult,
} from "@/features/admin/actions";
import { Button, buttonClasses } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function NewProductForm() {
  const [artist, setArtist] = useState("");
  const [album, setAlbum] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [frontPreviewUrl, setFrontPreviewUrl] = useState<string | null>(null);
  const [galleryCount, setGalleryCount] = useState(0);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, startTransition] = useTransition();

  const updateAutoSlug = (nextArtist: string, nextAlbum: string) => {
    if (!slugTouched) {
      setSlug(slugify(`${nextArtist} ${nextAlbum}`));
    }
  };

  const handleFrontImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setFrontPreviewUrl(url);
    } else {
      setFrontPreviewUrl(null);
    }
  };

  const handleGalleryChange = (e: ChangeEvent<HTMLInputElement>) => {
    setGalleryCount(e.target.files?.length ?? 0);
  };

  const handleAudioChange = (e: ChangeEvent<HTMLInputElement>) => {
    setAudioName(e.target.files?.[0]?.name ?? null);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const formData = new FormData(formEl);
    setResult(null);

    startTransition(async () => {
      const res = await adminCreateProductAction(formData);
      setResult(res);
      if (res.ok) {
        formEl.reset();
        setArtist("");
        setAlbum("");
        setSlug("");
        setSlugTouched(false);
        setFrontPreviewUrl(null);
        setGalleryCount(0);
        setAudioName(null);
      }
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 border border-secondary bg-surface p-5 sm:p-6"
    >
      {/* 1. Upload Foto & Audio Kaset */}
      <div className="space-y-4 border-b border-secondary pb-5">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-neon">
          1. Foto Produk Asli & Audio Preview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-primary/70 bg-[#09080A] p-4 text-center hover:border-neon">
            {frontPreviewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={frontPreviewUrl}
                alt="Preview foto utama kaset"
                className="h-36 w-36 border border-secondary object-cover"
              />
            ) : (
              <ImagePlus className="h-7 w-7 text-neon" />
            )}
            <span className="font-mono text-xs font-bold uppercase text-ivory">
              Foto Utama Kaset (Depan) *
            </span>
            <span className="text-[11px] text-muted">
              JPG, PNG, WebP · Maks 5 MB
            </span>
            <input
              type="file"
              name="frontImage"
              accept="image/jpeg,image/png,image/webp"
              required
              onChange={handleFrontImageChange}
              className="sr-only"
            />
          </label>

          <div className="flex flex-col gap-3">
            <label className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-secondary bg-[#09080A] p-4 text-center hover:border-primary">
              <Upload className="h-5 w-5 text-muted" />
              <span className="font-mono text-[11px] font-bold uppercase text-ivory">
                Foto Galeri Tambahan (Opsional)
              </span>
              <span className="text-[11px] text-muted">
                {galleryCount > 0
                  ? `${galleryCount} foto dipilih (Belakang / J-Card / Cacat)`
                  : "Pilih hingga 4 foto (Belakang, J-Card, Case)"}
              </span>
              <input
                type="file"
                name="galleryImages"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleGalleryChange}
                className="sr-only"
              />
            </label>

            <label className="flex flex-1 cursor-pointer flex-col items-center justify-center gap-1.5 border border-dashed border-secondary bg-[#09080A] p-4 text-center hover:border-primary">
              <Music className="h-5 w-5 text-neon" />
              <span className="font-mono text-[11px] font-bold uppercase text-ivory">
                Audio Preview Lagu (Opsional)
              </span>
              <span className="text-[11px] text-muted">
                {audioName
                  ? `Terpilih: ${audioName}`
                  : "MP3 / WAV / M4A · Maks 8 MB (otomatis putar 20 dtk)"}
              </span>
              <input
                type="file"
                name="previewAudio"
                accept="audio/mpeg,audio/wav,audio/mp4,audio/ogg,.mp3,.wav,.m4a,.ogg"
                onChange={handleAudioChange}
                className="sr-only"
              />
            </label>
          </div>
        </div>
      </div>

      {/* 2. Informasi Dasar Kaset */}
      <div className="space-y-4 border-b border-secondary pb-5">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-neon">
          2. Informasi Album & Harga
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Nama Artis / Band *
            </label>
            <input
              name="artistName"
              value={artist}
              onChange={(e) => {
                setArtist(e.target.value);
                updateAutoSlug(e.target.value, album);
              }}
              placeholder="Contoh: Slank / Metallica"
              required
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Judul Album *
            </label>
            <input
              name="albumTitle"
              value={album}
              onChange={(e) => {
                setAlbum(e.target.value);
                updateAutoSlug(artist, e.target.value);
              }}
              placeholder="Contoh: Suit-Suit... He-He"
              required
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              SKU Unik *
            </label>
            <input
              name="sku"
              placeholder="Contoh: KP666-RCK-011"
              required
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              URL Slug (otomatis) *
            </label>
            <input
              name="slug"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="slank-suit-suit-he-he"
              required
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Genre
            </label>
            <select
              name="genreSlug"
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            >
              {INITIAL_GENRES.map((g) => (
                <option key={g.slug} value={g.slug}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Kategori
            </label>
            <select
              name="category"
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            >
              {PRODUCT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Tahun Rilis
            </label>
            <input
              name="releaseYear"
              type="number"
              min={1950}
              max={2030}
              placeholder="Contoh: 1994"
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Label Rekaman
            </label>
            <input
              name="recordLabel"
              placeholder="Contoh: Musica Studio's / Atlantic"
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
              Negara Rilis
            </label>
            <input
              name="countryOfOrigin"
              defaultValue="Indonesia"
              className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
                Harga (IDR) *
              </label>
              <input
                name="sellingPriceIdr"
                type="number"
                min={1000}
                placeholder="150000"
                required
                className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
                Stok Unit *
              </label>
              <input
                name="stockQuantity"
                type="number"
                min={1}
                defaultValue={1}
                required
                className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-sm"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-5 pt-2 font-mono text-xs text-ivory">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isNewArrival" defaultChecked />
            Tampilkan di New Arrivals
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isFeatured" />
            Featured Collection
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" name="isRareFind" />
            Rare Finds
          </label>
        </div>
      </div>

      {/* 3. Kondisi 4 Bagian & Uji Putar */}
      <div className="space-y-4 border-b border-secondary pb-5">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-neon">
          3. Grading Kondisi Fisik & Uji Putar
        </h2>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(
            [
              { field: "cassetteGrade", label: "Cangkang / Shell" },
              { field: "tapeGrade", label: "Pita / Tape" },
              { field: "jcardGrade", label: "J-Card / Cover" },
              { field: "caseGrade", label: "Case / Kotak" },
            ] as const
          ).map(({ field, label }) => (
            <div key={field}>
              <label className="mb-1 block font-mono text-[10px] uppercase text-muted">
                {label}
              </label>
              <select
                name={field}
                defaultValue="VG+"
                className="min-h-[42px] w-full border border-ivory/25 bg-[#09080A] px-2.5 py-2 font-mono text-xs text-ivory"
              >
                {CASSETTE_GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>

        <div>
          <label className="mb-1 block font-mono text-[11px] uppercase text-ivory">
            Status Uji Putar (Playback)
          </label>
          <select
            name="playbackTestStatus"
            className="min-h-[44px] w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-xs text-ivory"
          >
            {PLAYBACK_TEST_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <textarea
            name="playbackTestNotes"
            placeholder="Catatan uji putar (contoh: Sudah diuji di deck stereo, suara jernih tanpa mendem)"
            rows={2}
            className="w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
          />
          <textarea
            name="physicalDefects"
            placeholder="Cacat fisik jujur (contoh: Case ada goresan halus pemakaian, J-card utuh)"
            rows={2}
            className="w-full border border-ivory/25 bg-[#09080A] px-3 py-2 text-base text-ivory sm:text-xs"
          />
        </div>
      </div>

      {/* 4. Daftar Lagu */}
      <div>
        <label className="mb-1 block font-mono text-[11px] uppercase text-muted">
          4. Tracklist Album (Opsional — format: Side | No | Judul | Durasi)
        </label>
        <textarea
          name="tracklistText"
          placeholder={"A | 1 | Lagu Pertama | 03:45\nB | 1 | Lagu Kedua | 04:12"}
          rows={4}
          className="w-full border border-ivory/25 bg-[#09080A] px-3 py-2 font-mono text-base text-ivory sm:text-xs"
        />
      </div>

      {result ? (
        result.ok ? (
          <div className="space-y-3">
            <SuccessBanner message={result.message} />
            {result.slug ? (
              <Link
                href={`/product/${result.slug}`}
                className={buttonClasses({ variant: "outline", size: "sm" })}
              >
                Lihat Halaman Produk Live →
              </Link>
            ) : null}
          </div>
        ) : (
          <ErrorState title="Upload Gagal" description={result.message} />
        )
      ) : null}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        disabled={isPending}
        className="min-h-[48px] w-full"
      >
        {isPending ? "Mengunggah Foto & Menyimpan..." : "Upload & Publikasikan Kaset"}
      </Button>
    </form>
  );
}
