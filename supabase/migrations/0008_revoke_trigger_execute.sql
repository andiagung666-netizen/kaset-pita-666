-- Security Hardening: Revoke public/anon/authenticated EXECUTE on trigger function

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon, authenticated;
