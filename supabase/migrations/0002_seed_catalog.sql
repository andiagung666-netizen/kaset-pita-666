-- Phase 2: Initial Seed Data (Categories, 11 Genres, Store Settings)

INSERT INTO public.store_settings (id, store_name, announcement_id, announcement_en, default_currency, reservation_timeout_minutes)
VALUES (
  1,
  'KASET PITA 666',
  'Rilisan kaset pita Indonesia & internasional terbaru hadir setiap minggu • Pengiriman terlacak ke seluruh Indonesia & mancanegara',
  'Weekly Indonesian & international cassette drops • Tracked shipping from Indonesia worldwide',
  'IDR',
  15
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.categories (slug, name_id, name_en, sort_order) VALUES
  ('vintage-cassette', 'Kaset Vintage', 'Vintage Cassette', 1),
  ('secondhand-cassette', 'Kaset Bekas', 'Secondhand Cassette', 2),
  ('rare-cassette', 'Kaset Langka', 'Rare Cassette', 3),
  ('limited-edition', 'Edisi Terbatas', 'Limited Edition', 4),
  ('japanese-cassette', 'Kaset Jepang', 'Japanese Cassette', 5),
  ('indonesian-cassette', 'Kaset Indonesia', 'Indonesian Cassette', 6),
  ('international-collection', 'Koleksi Internasional', 'International Collection', 7),
  ('special-collection', 'Koleksi Spesial', 'Special Collection', 8)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.genres (slug, name, sort_order) VALUES
  ('rock', 'Rock', 1),
  ('metal', 'Metal', 2),
  ('alternative', 'Alternative', 3),
  ('indie', 'Indie', 4),
  ('hip-hop', 'Hip-Hop', 5),
  ('pop', 'Pop', 6),
  ('jazz', 'Jazz', 7),
  ('electronic', 'Electronic', 8),
  ('classical', 'Classical', 9),
  ('soundtrack', 'Soundtrack', 10),
  ('rnb', 'R&B', 11)
ON CONFLICT (slug) DO NOTHING;
