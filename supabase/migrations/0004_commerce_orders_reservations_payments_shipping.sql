-- Phase 4: Kaset Pita 666 — Orders, Atomic Stock Reservations, Payments, Webhooks & Shipping

-- ---------------------------------------------------------------------------
-- 1. Shipping Zones & Admin-Managed Rates
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shipping_zones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  name_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  countries TEXT[] NOT NULL DEFAULT '{}',
  is_allowed BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shipping_rates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id UUID NOT NULL REFERENCES public.shipping_zones(id) ON DELETE CASCADE,
  method_code TEXT NOT NULL,
  name_id TEXT NOT NULL,
  name_en TEXT NOT NULL,
  base_rate_idr BIGINT NOT NULL CHECK (base_rate_idr >= 0),
  estimated_days_min INTEGER NOT NULL CHECK (estimated_days_min >= 1),
  estimated_days_max INTEGER NOT NULL CHECK (estimated_days_max >= estimated_days_min),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (zone_id, method_code)
);

-- ---------------------------------------------------------------------------
-- 2. Orders & Immutable Order Item Snapshots
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  guest_email TEXT,
  guest_access_token_hash TEXT,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address_snapshot JSONB NOT NULL,
  shipping_zone_id UUID REFERENCES public.shipping_zones(id),
  shipping_rate_id UUID REFERENCES public.shipping_rates(id),

  subtotal_idr BIGINT NOT NULL CHECK (subtotal_idr >= 0),
  shipping_fee_idr BIGINT NOT NULL CHECK (shipping_fee_idr >= 0),
  tax_idr BIGINT NOT NULL DEFAULT 0 CHECK (tax_idr >= 0),
  discount_idr BIGINT NOT NULL DEFAULT 0 CHECK (discount_idr >= 0),
  total_idr BIGINT NOT NULL CHECK (total_idr >= 0),
  currency TEXT NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),

  order_status TEXT NOT NULL DEFAULT 'pending_payment'
    CHECK (order_status IN ('pending_payment', 'paid', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded')),
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'failed', 'expired', 'refunded')),

  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status, payment_status);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id),
  inventory_unit_id UUID NOT NULL REFERENCES public.inventory_units(id),
  sku TEXT NOT NULL,
  album_title TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  condition_snapshot JSONB NOT NULL,
  unit_price_idr BIGINT NOT NULL CHECK (unit_price_idr >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);

-- ---------------------------------------------------------------------------
-- 3. Inventory Reservations (15-min TTL, One Active Reservation Per Unit)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  inventory_unit_id UUID NOT NULL REFERENCES public.inventory_units(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'confirmed', 'released', 'expired')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_active_reservation_per_unit
  ON public.order_reservations(inventory_unit_id)
  WHERE status = 'active';

CREATE INDEX IF NOT EXISTS idx_order_reservations_expires
  ON public.order_reservations(expires_at)
  WHERE status = 'active';

-- ---------------------------------------------------------------------------
-- 4. Payments & Idempotent Webhook Event Log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  provider_reference TEXT,
  idempotency_key TEXT NOT NULL UNIQUE,
  amount_idr BIGINT NOT NULL CHECK (amount_idr >= 0),
  currency TEXT NOT NULL DEFAULT 'IDR',
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'failed', 'expired', 'refunded')),
  payment_url TEXT,
  expires_at TIMESTAMPTZ,
  raw_response JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL,
  provider_event_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  signature_valid BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL,
  processed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_event_id)
);

-- ---------------------------------------------------------------------------
-- 5. Shipments
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shipping_rate_id UUID REFERENCES public.shipping_rates(id),
  carrier_name TEXT,
  tracking_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'packed', 'shipped', 'in_transit', 'delivered')),
  shipped_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- 6. Atomic RPC: Release Expired Reservations
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_released INTEGER := 0;
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT r.id AS reservation_id, r.order_id, r.inventory_unit_id
    FROM public.order_reservations r
    WHERE r.status = 'active' AND r.expires_at < NOW()
    FOR UPDATE SKIP LOCKED
  LOOP
    UPDATE public.order_reservations
    SET status = 'expired', updated_at = NOW()
    WHERE id = v_rec.reservation_id;

    UPDATE public.inventory_units
    SET status = 'available', updated_at = NOW()
    WHERE id = v_rec.inventory_unit_id AND status = 'reserved';

    INSERT INTO public.inventory_movements (
      inventory_unit_id, movement_type, previous_status, new_status, reference_id, reason
    ) VALUES (
      v_rec.inventory_unit_id, 'release', 'reserved', 'available', v_rec.order_id::TEXT, 'Reservation expired'
    );

    UPDATE public.orders
    SET order_status = 'cancelled', payment_status = 'expired', updated_at = NOW()
    WHERE id = v_rec.order_id AND order_status = 'pending_payment';

    v_released := v_released + 1;
  END LOOP;

  RETURN v_released;
END;
$$;

-- ---------------------------------------------------------------------------
-- 7. Row Level Security (Deny-by-default)
-- ---------------------------------------------------------------------------
ALTER TABLE public.shipping_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipping_rates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read shipping_zones" ON public.shipping_zones;
CREATE POLICY "Public read shipping_zones" ON public.shipping_zones
  FOR SELECT USING (is_allowed = TRUE);

DROP POLICY IF EXISTS "Public read shipping_rates" ON public.shipping_rates;
CREATE POLICY "Public read shipping_rates" ON public.shipping_rates
  FOR SELECT USING (is_active = TRUE);

DROP POLICY IF EXISTS "Users read own orders" ON public.orders;
CREATE POLICY "Users read own orders" ON public.orders
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Users read own order_items" ON public.order_items;
CREATE POLICY "Users read own order_items" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Users read own shipments" ON public.shipments;
CREATE POLICY "Users read own shipments" ON public.shipments
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin())
    )
  );

-- ---------------------------------------------------------------------------
-- 8. Seed Initial Admin-Managed Shipping Zones & Rates
-- ---------------------------------------------------------------------------
INSERT INTO public.shipping_zones (code, name_id, name_en, countries, is_allowed, sort_order) VALUES
  ('ID_DOMESTIC', 'Indonesia Domestik', 'Indonesia Domestic', ARRAY['ID'], TRUE, 1),
  ('SEA', 'Asia Tenggara', 'Southeast Asia', ARRAY['SG', 'MY', 'TH', 'PH', 'VN', 'BN'], TRUE, 2),
  ('INTL_MAJOR', 'Internasional (Asia Pasifik, Eropa & Amerika Utara)', 'International (APAC, Europe & North America)', ARRAY['JP', 'KR', 'AU', 'NZ', 'US', 'CA', 'GB', 'DE', 'FR', 'NL'], TRUE, 3)
ON CONFLICT (code) DO NOTHING;

INSERT INTO public.shipping_rates (zone_id, method_code, name_id, name_en, base_rate_idr, estimated_days_min, estimated_days_max)
SELECT id, 'REG_ID', 'Kurir Reguler Terlacak (Indonesia)', 'Tracked Domestic Courier', 25000, 2, 5
FROM public.shipping_zones WHERE code = 'ID_DOMESTIC'
ON CONFLICT (zone_id, method_code) DO NOTHING;

INSERT INTO public.shipping_rates (zone_id, method_code, name_id, name_en, base_rate_idr, estimated_days_min, estimated_days_max)
SELECT id, 'SEA_AIR', 'Pengiriman Udara Terlacak (Asia Tenggara)', 'Tracked Air Parcel (SEA)', 165000, 5, 10
FROM public.shipping_zones WHERE code = 'SEA'
ON CONFLICT (zone_id, method_code) DO NOTHING;

INSERT INTO public.shipping_rates (zone_id, method_code, name_id, name_en, base_rate_idr, estimated_days_min, estimated_days_max)
SELECT id, 'INTL_EMS', 'Pos Ekspres Internasional Terlacak', 'International Tracked Express', 385000, 7, 14
FROM public.shipping_zones WHERE code = 'INTL_MAJOR'
ON CONFLICT (zone_id, method_code) DO NOTHING;
