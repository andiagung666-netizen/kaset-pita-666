-- Phase 2: Kaset Pita 666 — Catalog, Condition Grading, Inventory Units & RLS
-- Safe, idempotent migration for PostgreSQL / Supabase

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. Categories & Genres
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_id TEXT,
  description_en TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.genres (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL UNIQUE,
  image_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 2. Products (Secondhand Cassette Listings)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sku TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  album_title TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  description_id TEXT,
  description_en TEXT,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  release_year INTEGER CHECK (release_year IS NULL OR (release_year >= 1950 AND release_year <= 2100)),
  record_label TEXT,
  country_of_origin TEXT NOT NULL DEFAULT 'Indonesia',
  language TEXT NOT NULL DEFAULT 'Indonesian',
  cassette_format TEXT NOT NULL DEFAULT 'Standard Cassette',

  -- Independent 4-part condition grading
  cassette_grade TEXT NOT NULL CHECK (cassette_grade IN ('M', 'NM', 'VG+', 'VG', 'G', 'F')),
  tape_grade TEXT NOT NULL CHECK (tape_grade IN ('M', 'NM', 'VG+', 'VG', 'G', 'F')),
  jcard_grade TEXT NOT NULL CHECK (jcard_grade IN ('M', 'NM', 'VG+', 'VG', 'G', 'F')),
  case_grade TEXT NOT NULL CHECK (case_grade IN ('M', 'NM', 'VG+', 'VG', 'G', 'F')),

  -- Playback verification & defect transparency
  playback_test_status TEXT NOT NULL DEFAULT 'not_tested'
    CHECK (playback_test_status IN ('tested_working', 'tested_with_issues', 'not_tested')),
  playback_test_notes_id TEXT,
  playback_test_notes_en TEXT,
  physical_defects_id TEXT,
  physical_defects_en TEXT,

  -- Commercial (Base price always stored in integer IDR)
  selling_price_idr BIGINT NOT NULL CHECK (selling_price_idr >= 0),
  compare_at_price_idr BIGINT CHECK (compare_at_price_idr IS NULL OR compare_at_price_idr >= 0),
  currency TEXT NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_new_arrival BOOLEAN NOT NULL DEFAULT FALSE,
  is_rare_find BOOLEAN NOT NULL DEFAULT FALSE,
  publication_status TEXT NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'published', 'archived')),

  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_publication_status ON public.products(publication_status);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured) WHERE publication_status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_new_arrival ON public.products(is_new_arrival) WHERE publication_status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_rare_find ON public.products(is_rare_find) WHERE publication_status = 'published';
CREATE INDEX IF NOT EXISTS idx_products_price ON public.products(selling_price_idr);

CREATE TABLE IF NOT EXISTS public.product_genres (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  genre_id UUID NOT NULL REFERENCES public.genres(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, genre_id)
);

CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  alt_text TEXT NOT NULL,
  image_role TEXT NOT NULL DEFAULT 'front'
    CHECK (image_role IN ('front', 'back', 'jcard', 'case', 'defect', 'label', 'detail')),
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, sort_order);

-- ---------------------------------------------------------------------------
-- 3. Inventory Units & Audit Movements (Anti-Oversell Foundation)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  unit_code TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'available'
    CHECK (status IN ('available', 'reserved', 'sold', 'damaged', 'archived')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_units_product_status
  ON public.inventory_units(product_id, status);

CREATE TABLE IF NOT EXISTS public.inventory_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  inventory_unit_id UUID NOT NULL REFERENCES public.inventory_units(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL
    CHECK (movement_type IN ('initial', 'reservation', 'release', 'sale', 'refund_restock', 'manual_adjustment')),
  previous_status TEXT,
  new_status TEXT NOT NULL,
  reference_id TEXT,
  reason TEXT,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_movements_unit
  ON public.inventory_movements(inventory_unit_id, created_at DESC);

-- ---------------------------------------------------------------------------
-- 4. Store Settings (Singleton Configuration)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  store_name TEXT NOT NULL DEFAULT 'KASET PITA 666',
  announcement_id TEXT,
  announcement_en TEXT,
  default_currency TEXT NOT NULL DEFAULT 'IDR',
  reservation_timeout_minutes INTEGER NOT NULL DEFAULT 15 CHECK (reservation_timeout_minutes BETWEEN 5 AND 60),
  whatsapp_number TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 5. Row Level Security (Deny-by-default; public read for published catalog)
-- ---------------------------------------------------------------------------
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_genres ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read categories" ON public.categories;
CREATE POLICY "Public read categories" ON public.categories
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read genres" ON public.genres;
CREATE POLICY "Public read genres" ON public.genres
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Public read published products" ON public.products;
CREATE POLICY "Public read published products" ON public.products
  FOR SELECT USING (publication_status = 'published');

DROP POLICY IF EXISTS "Public read product_genres" ON public.product_genres;
CREATE POLICY "Public read product_genres" ON public.product_genres
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS "Public read product_images" ON public.product_images;
CREATE POLICY "Public read product_images" ON public.product_images
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS "Public read available inventory_units" ON public.inventory_units;
CREATE POLICY "Public read available inventory_units" ON public.inventory_units
  FOR SELECT USING (status = 'available');

DROP POLICY IF EXISTS "Public read store_settings" ON public.store_settings;
CREATE POLICY "Public read store_settings" ON public.store_settings
  FOR SELECT USING (TRUE);
