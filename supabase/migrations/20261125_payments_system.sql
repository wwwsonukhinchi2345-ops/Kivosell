-- KivoSell Payment Management System Schema & Row Level Security Policies
-- Ready for PostgreSQL / Supabase deployment

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Merchant Payment Gateway Configurations (non-secret metadata only; secrets stay in Edge/Server Secrets)
CREATE TABLE IF NOT EXISTS public.payment_gateway_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL UNIQUE,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'none' CHECK (provider IN ('none', 'razorpay', 'stripe', 'cashfree', 'upi_direct')),
  publishable_key_id TEXT NOT NULL DEFAULT '',
  merchant_upi_id TEXT NOT NULL DEFAULT '',
  cod_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  upi_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  online_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  is_live_mode BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Payment Links
CREATE TABLE IF NOT EXISTS public.payment_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  link_code TEXT NOT NULL UNIQUE,
  creation_method TEXT NOT NULL CHECK (creation_method IN ('product', 'custom')),
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  amount NUMERIC(12, 2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Paid', 'Expired', 'Cancelled')),
  expires_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Payment Link Line Items
CREATE TABLE IF NOT EXISTS public.payment_link_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL,
  payment_link_id UUID NOT NULL REFERENCES public.payment_links(id) ON DELETE CASCADE,
  catalogue_id TEXT,
  product_id TEXT,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Payment Transactions
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  payment_link_id UUID REFERENCES public.payment_links(id) ON DELETE SET NULL,
  order_id TEXT NOT NULL DEFAULT '',
  transaction_ref TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL DEFAULT '',
  customer_phone TEXT NOT NULL DEFAULT '',
  customer_email TEXT NOT NULL DEFAULT '',
  product_name TEXT NOT NULL,
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  refunded_amount NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (refunded_amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT NOT NULL DEFAULT 'UPI',
  payment_gateway TEXT NOT NULL DEFAULT 'Not Configured',
  gateway_order_id TEXT NOT NULL DEFAULT '',
  gateway_reference_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Pending' CHECK (status IN ('Successful', 'Pending', 'Failed', 'Refunded')),
  failure_reason TEXT NOT NULL DEFAULT '',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Payment Status Audit History
CREATE TABLE IF NOT EXISTS public.payment_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('transaction', 'link')),
  entity_id UUID NOT NULL,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'system' CHECK (source IN ('system', 'merchant', 'gateway_webhook', 'gateway_verify')),
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_links_business_status ON public.payment_links (business_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_link_items_link ON public.payment_link_items (payment_link_id);
CREATE INDEX IF NOT EXISTS idx_payment_tx_business_status ON public.payment_transactions (business_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_payment_history_entity ON public.payment_status_history (business_id, entity_type, entity_id, created_at DESC);

-- Enable Row Level Security (Strict Multi-Tenant Business Isolation)
ALTER TABLE public.payment_gateway_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_link_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_status_history ENABLE ROW LEVEL SECURITY;

-- Policies: A business user may only read/write rows owned by their authenticated user/business claim
CREATE POLICY "gateway_config_owner_isolation" ON public.payment_gateway_configs
  FOR ALL USING (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  )
  WITH CHECK (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  );

CREATE POLICY "payment_links_owner_isolation" ON public.payment_links
  FOR ALL USING (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  )
  WITH CHECK (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  );

CREATE POLICY "payment_link_items_owner_isolation" ON public.payment_link_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.payment_links pl
      WHERE pl.id = payment_link_items.payment_link_id
        AND (pl.owner_user_id = auth.uid() OR pl.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.payment_links pl
      WHERE pl.id = payment_link_items.payment_link_id
        AND (pl.owner_user_id = auth.uid() OR pl.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  );

CREATE POLICY "payment_transactions_owner_isolation" ON public.payment_transactions
  FOR ALL USING (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  )
  WITH CHECK (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  );

CREATE POLICY "payment_status_history_owner_isolation" ON public.payment_status_history
  FOR ALL USING (
    business_id = COALESCE(auth.jwt() ->> 'business_id', '')
    OR EXISTS (
      SELECT 1 FROM public.payment_transactions pt
      WHERE pt.id = payment_status_history.entity_id AND pt.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.payment_links pl
      WHERE pl.id = payment_status_history.entity_id AND pl.owner_user_id = auth.uid()
    )
  )
  WITH CHECK (
    business_id = COALESCE(auth.jwt() ->> 'business_id', '')
    OR EXISTS (
      SELECT 1 FROM public.payment_transactions pt
      WHERE pt.id = payment_status_history.entity_id AND pt.owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.payment_links pl
      WHERE pl.id = payment_status_history.entity_id AND pl.business_id = COALESCE(auth.jwt() ->> 'business_id', '')
    )
  );
