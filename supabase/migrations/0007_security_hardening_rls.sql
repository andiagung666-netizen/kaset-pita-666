-- Phase 6/7 Security Hardening: Align Owner-only RLS on store_settings & Admin Catalog/Shipping Policies

-- ---------------------------------------------------------------------------
-- 1. Restrict store_settings UPDATE to Owner role only (matches PRD RBAC)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins manage store_settings" ON public.store_settings;
CREATE POLICY "Owner manage store_settings" ON public.store_settings
  FOR UPDATE USING (public.current_user_role() = 'owner')
  WITH CHECK (public.current_user_role() = 'owner');

-- ---------------------------------------------------------------------------
-- 2. Admin write policies for related catalog & shipping tables
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Admins manage product_images" ON public.product_images;
CREATE POLICY "Admins manage product_images" ON public.product_images
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage product_genres" ON public.product_genres;
CREATE POLICY "Admins manage product_genres" ON public.product_genres
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage genres" ON public.genres;
CREATE POLICY "Admins manage genres" ON public.genres
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage shipments" ON public.shipments;
CREATE POLICY "Admins manage shipments" ON public.shipments
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage shipping_zones" ON public.shipping_zones;
CREATE POLICY "Admins manage shipping_zones" ON public.shipping_zones
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage shipping_rates" ON public.shipping_rates;
CREATE POLICY "Admins manage shipping_rates" ON public.shipping_rates
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Allow admins to append audit_logs (immutable: no UPDATE/DELETE policy)
DROP POLICY IF EXISTS "Admins insert audit_logs" ON public.audit_logs;
CREATE POLICY "Admins insert audit_logs" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_admin());

-- ---------------------------------------------------------------------------
-- 3. Restrict SECURITY DEFINER maintenance RPC to service_role only
-- ---------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.release_expired_reservations() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.release_expired_reservations() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_reservations() TO service_role;
