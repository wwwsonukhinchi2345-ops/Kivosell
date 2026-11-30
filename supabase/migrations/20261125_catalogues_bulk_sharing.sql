-- KivoSell Catalogues, Categories, Labels & Bulk Sharing Schema + RLS Policies
-- Ready for PostgreSQL / Supabase deployment without modifying unrelated tables

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Catalogues Table (multi-tenant isolated, public slug + homepage publish flag)
CREATE TABLE IF NOT EXISTS public.catalogues (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  cover_image TEXT NOT NULL DEFAULT '',
  public_slug TEXT NOT NULL UNIQUE,
  is_published_to_homepage BOOLEAN NOT NULL DEFAULT FALSE,
  product_count INTEGER NOT NULL DEFAULT 0 CHECK (product_count >= 0),
  visitor_count INTEGER NOT NULL DEFAULT 0 CHECK (visitor_count >= 0),
  enquiry_count INTEGER NOT NULL DEFAULT 0 CHECK (enquiry_count >= 0),
  last_opened_date TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Catalogue Products Table
CREATE TABLE IF NOT EXISTS public.catalogue_products (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL,
  catalogue_id TEXT NOT NULL REFERENCES public.catalogues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  image TEXT NOT NULL DEFAULT '',
  sku TEXT NOT NULL DEFAULT '',
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Catalogue Labels Table (distinct from product categories; unique per business case-insensitively)
CREATE TABLE IF NOT EXISTS public.catalogue_labels (
  id TEXT PRIMARY KEY,
  business_id TEXT NOT NULL,
  owner_user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_catalogue_labels_unique_name
  ON public.catalogue_labels (business_id, LOWER(name));

-- 4. Catalogue Label Assignments Junction Table (prevents duplicate assignments)
CREATE TABLE IF NOT EXISTS public.catalogue_label_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id TEXT NOT NULL,
  catalogue_id TEXT NOT NULL REFERENCES public.catalogues(id) ON DELETE CASCADE,
  label_id TEXT NOT NULL REFERENCES public.catalogue_labels(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (catalogue_id, label_id)
);

CREATE INDEX IF NOT EXISTS idx_catalogues_business_updated
  ON public.catalogues (business_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_catalogue_products_cat
  ON public.catalogue_products (catalogue_id);
CREATE INDEX IF NOT EXISTS idx_catalogue_label_assign_cat
  ON public.catalogue_label_assignments (business_id, catalogue_id, label_id);

-- Enable Row Level Security
ALTER TABLE public.catalogues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogue_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogue_labels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogue_label_assignments ENABLE ROW LEVEL SECURITY;

-- Owner / Business Isolation Policies
CREATE POLICY "catalogues_owner_isolation" ON public.catalogues
  FOR ALL USING (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  )
  WITH CHECK (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  );

-- Public Read Policy for shared catalogue links
CREATE POLICY "catalogues_public_share_read" ON public.catalogues
  FOR SELECT USING (
    public_slug IS NOT NULL
  );

CREATE POLICY "catalogue_products_owner_isolation" ON public.catalogue_products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.catalogues c
      WHERE c.id = catalogue_products.catalogue_id
        AND (c.owner_user_id = auth.uid() OR c.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.catalogues c
      WHERE c.id = catalogue_products.catalogue_id
        AND (c.owner_user_id = auth.uid() OR c.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  );

CREATE POLICY "catalogue_products_public_read" ON public.catalogue_products
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.catalogues c
      WHERE c.id = catalogue_products.catalogue_id
        AND c.public_slug IS NOT NULL
    )
  );

CREATE POLICY "catalogue_labels_owner_isolation" ON public.catalogue_labels
  FOR ALL USING (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  )
  WITH CHECK (
    auth.uid() = owner_user_id
    OR business_id = COALESCE(auth.jwt() ->> 'business_id', '')
  );

CREATE POLICY "catalogue_label_assignments_owner_isolation" ON public.catalogue_label_assignments
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.catalogues c
      WHERE c.id = catalogue_label_assignments.catalogue_id
        AND (c.owner_user_id = auth.uid() OR c.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.catalogues c
      WHERE c.id = catalogue_label_assignments.catalogue_id
        AND (c.owner_user_id = auth.uid() OR c.business_id = COALESCE(auth.jwt() ->> 'business_id', ''))
    )
  );
