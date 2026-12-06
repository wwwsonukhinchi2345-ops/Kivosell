# Public Storefront Launch Readiness

## Current verified state

- The Store Builder renders `PublicStorefrontView` as an in-app preview. Its UI explicitly identifies the preview as local-browser-only.
- `StoreProfileAndDomainPanel` says domain management is a frontend preview in this phase; it does not provision DNS records, SSL, or real domain routing.
- The main application server serves the built SPA and falls back to `index.html`. The React app currently has no customer-facing route that resolves a store by `public_slug`.
- The Store Management URL card previously offered a share action for a generated `.kivosell.store` address even though the public runtime is not implemented. That action is now disabled with a clear launch-pending message.
- `public_storefront_settings` contains the public slug, publication flag, title, description and SEO metadata. Anonymous SELECT is restricted to published rows.
- `store_settings` stores the full merchant settings JSON. Its current RLS SELECT policy is authenticated-owner-only. It must not be made anonymous-readable: the JSON contains merchant-only settings and may include private configuration.
- Existing catalogue/product RLS policies separately govern published catalogue content. Public storefront responses must continue to respect those policies and strip private product fields.

## Required work before a real customer launch

1. Add a customer-facing public storefront runtime and route. Support the intended URL scheme consistently (subdomain or path); do not mix the existing `kivosell.store/<slug>` demo links with `<slug>.kivosell.store` without a deliberate routing decision.
2. Add a server-side or tightly scoped database read path that resolves a published slug and returns only an explicit allowlist of public fields. Never return the raw `store_settings.settings` JSON to anonymous clients.
3. Build a sanitized published-store projection from the saved/published Store Builder configuration. Include only public profile, theme, navigation, homepage sections, SEO fields, and published catalogue/product data. Exclude customer lists, internal costs, supplier notes, API keys, webhook URLs, private notes, and unpublished content.
4. Ensure draft/unpublished stores return not-found to anonymous visitors. Test slug collisions and ownership boundaries.
5. Configure wildcard DNS/CNAME and TLS at the actual hosting provider. A UI preview or staged DNS instruction is not proof that routing or SSL is active.
6. Add automated tests for anonymous published access, draft denial, private-field redaction, invalid/unknown slugs, and public catalogue visibility.
7. Enable the Store Website share action only after the public route and real hosting have been verified end-to-end.

## Recent Store Management fixes

- Store domain input now accepts a KivoSell slug and normalizes it to `.kivosell.store`.
- Domain persistence is awaited before the UI reports success; failures remain visible in the edit dialog.
- Legacy `.kivosell.app` store addresses are normalized to the current `.kivosell.store` convention.
- Share fallback now reports whether copying actually succeeded.
- The customer-facing share action is disabled until public hosting and routing are implemented.

## Release safety rule

Do not describe a store as live merely because its slug is saved, a preview says Published, or a DNS record is displayed. A real anonymous browser visit to the exact customer URL must render the correct published store without exposing merchant-only data.
