-- Catalogue-level publication is independent from the company storefront.
-- Existing catalogues default to draft so private items are not exposed by rollout.
ALTER TABLE public.catalogues
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;

-- Preserve the pre-migration public behaviour of existing catalogues.
-- The application previously treated every existing catalogue as published.
UPDATE public.catalogues
SET is_published = true
WHERE is_published = false;

-- Signed-in visitors must receive the same published storefront visibility as anonymous visitors.
DROP POLICY IF EXISTS "Public can read published storefront settings" ON public.public_storefront_settings;
CREATE POLICY "Public can read published storefront settings"
  ON public.public_storefront_settings
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

DROP POLICY IF EXISTS "Public can read published catalogues" ON public.catalogues;
CREATE POLICY "Public can read published catalogues"
  ON public.catalogues
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.public_storefront_settings s
      WHERE s.company_id = catalogues.company_id
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Public can read products in published catalogues" ON public.catalogue_products;
CREATE POLICY "Public can read products in published catalogues"
  ON public.catalogue_products
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.catalogues c
      JOIN public.public_storefront_settings s
        ON s.company_id = c.company_id
      WHERE c.id = catalogue_products.catalogue_id
        AND c.is_published = true
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Public can read products listed in published catalogues" ON public.products;
CREATE POLICY "Public can read products listed in published catalogues"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.catalogue_products cp
      JOIN public.catalogues c
        ON c.id = cp.catalogue_id
      JOIN public.public_storefront_settings s
        ON s.company_id = c.company_id
      WHERE cp.product_id = products.id
        AND c.is_published = true
        AND s.is_published = true
    )
  );
