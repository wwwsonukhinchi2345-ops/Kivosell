-- Consolidate owner and published-public SELECT access for authenticated users.
-- Anonymous visitors retain the published-only SELECT policy. This preserves
-- the existing access predicates while avoiding duplicate permissive policies
-- for the authenticated role.

DROP POLICY IF EXISTS "Merchants can view own catalogues" ON public.catalogues;
DROP POLICY IF EXISTS "Public can read published catalogues" ON public.catalogues;
CREATE POLICY "Merchants can view own catalogues"
  ON public.catalogues
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR (
      is_published = true
      AND EXISTS (
        SELECT 1
        FROM public.public_storefront_settings s
        WHERE s.company_id = catalogues.company_id
          AND s.is_published = true
      )
    )
  );
CREATE POLICY "Public can read published catalogues"
  ON public.catalogues
  FOR SELECT
  TO anon
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.public_storefront_settings s
      WHERE s.company_id = catalogues.company_id
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Merchants can view own catalogue products" ON public.catalogue_products;
DROP POLICY IF EXISTS "Public can read products in published catalogues" ON public.catalogue_products;
CREATE POLICY "Merchants can view own catalogue products"
  ON public.catalogue_products
  FOR SELECT
  TO authenticated
  USING (
    (
      EXISTS (
        SELECT 1
        FROM public.catalogues c
        WHERE c.id = catalogue_products.catalogue_id
          AND c.user_id = (SELECT auth.uid())
      )
      AND EXISTS (
        SELECT 1
        FROM public.products p
        WHERE p.id = catalogue_products.product_id
          AND p.user_id = (SELECT auth.uid())
      )
    )
    OR EXISTS (
      SELECT 1
      FROM public.catalogues c
      JOIN public.public_storefront_settings s ON s.company_id = c.company_id
      WHERE c.id = catalogue_products.catalogue_id
        AND c.is_published = true
        AND s.is_published = true
    )
  );
CREATE POLICY "Public can read products in published catalogues"
  ON public.catalogue_products
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.catalogues c
      JOIN public.public_storefront_settings s ON s.company_id = c.company_id
      WHERE c.id = catalogue_products.catalogue_id
        AND c.is_published = true
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Merchants can view own products" ON public.products;
DROP POLICY IF EXISTS "Public can read products listed in published catalogues" ON public.products;
CREATE POLICY "Merchants can view own products"
  ON public.products
  FOR SELECT
  TO authenticated
  USING (
    user_id = (SELECT auth.uid())
    OR EXISTS (
      SELECT 1
      FROM public.catalogue_products cp
      JOIN public.catalogues c ON c.id = cp.catalogue_id
      JOIN public.public_storefront_settings s ON s.company_id = c.company_id
      WHERE cp.product_id = products.id
        AND c.is_published = true
        AND s.is_published = true
    )
  );
CREATE POLICY "Public can read products listed in published catalogues"
  ON public.products
  FOR SELECT
  TO anon
  USING (
    EXISTS (
      SELECT 1
      FROM public.catalogue_products cp
      JOIN public.catalogues c ON c.id = cp.catalogue_id
      JOIN public.public_storefront_settings s ON s.company_id = c.company_id
      WHERE cp.product_id = products.id
        AND c.is_published = true
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Owners read their storefront settings" ON public.public_storefront_settings;
DROP POLICY IF EXISTS "Public can read published storefront settings" ON public.public_storefront_settings;
CREATE POLICY "Owners read their storefront settings"
  ON public.public_storefront_settings
  FOR SELECT
  TO authenticated
  USING (
    (
      user_id = (SELECT auth.uid())
      AND EXISTS (
        SELECT 1
        FROM public."Companies" c
        WHERE c.id = public_storefront_settings.company_id
          AND c.user_id = (SELECT auth.uid())
      )
    )
    OR is_published = true
  );
CREATE POLICY "Public can read published storefront settings"
  ON public.public_storefront_settings
  FOR SELECT
  TO anon
  USING (is_published = true);
