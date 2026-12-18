-- Restore EXECUTE on auth signup trigger function for Supabase internal auth role
-- while keeping direct RPC execution revoked from anon and authenticated roles.

GRANT EXECUTE ON FUNCTION public.handle_new_user() TO supabase_auth_admin, postgres, service_role;
