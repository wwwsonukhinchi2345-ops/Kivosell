-- Store only an explicit public allowlist in the anonymously readable storefront row.
-- Private merchant settings remain in store_settings under owner-only RLS.
ALTER TABLE public.public_storefront_settings
  ADD COLUMN IF NOT EXISTS published_config jsonb;

COMMENT ON COLUMN public.public_storefront_settings.published_config IS
  'Allowlisted customer-facing storefront configuration only; never store raw merchant settings here.';
