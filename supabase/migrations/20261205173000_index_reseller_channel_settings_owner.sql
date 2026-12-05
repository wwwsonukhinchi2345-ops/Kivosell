-- Index the referencing column so owner lookups and auth.users deletes
-- do not require scanning reseller_channel_settings.
CREATE INDEX IF NOT EXISTS reseller_channel_settings_owner_user_id_idx
  ON public.reseller_channel_settings (owner_user_id);
