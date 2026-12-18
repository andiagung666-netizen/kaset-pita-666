-- Phase 5 Extension: Product Tracklist (Side A / Side B) & Optional Audio Preview

CREATE TABLE IF NOT EXISTS public.product_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  side TEXT NOT NULL DEFAULT 'A' CHECK (side IN ('A', 'B')),
  track_number INTEGER NOT NULL CHECK (track_number >= 1 AND track_number <= 99),
  title TEXT NOT NULL,
  duration TEXT,
  preview_audio_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, side, track_number)
);

CREATE INDEX IF NOT EXISTS idx_product_tracks_product
  ON public.product_tracks(product_id, side, track_number);

ALTER TABLE public.product_tracks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read published product tracks" ON public.product_tracks;
CREATE POLICY "Public read published product tracks" ON public.product_tracks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_id AND p.publication_status = 'published'
    )
  );

DROP POLICY IF EXISTS "Admins manage product tracks" ON public.product_tracks;
CREATE POLICY "Admins manage product tracks" ON public.product_tracks
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());
