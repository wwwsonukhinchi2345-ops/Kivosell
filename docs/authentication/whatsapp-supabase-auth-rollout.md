# WhatsApp OTP with Supabase Auth — rollout plan

## Decision

Use Supabase Phone Auth as the source of truth for OTP generation, expiry, verification, and session issuance. Keep Meta WhatsApp Cloud API as the message delivery provider by configuring the Supabase **Send SMS Auth Hook** to call a server-side KivoSell endpoint.

Do not create a second OTP authority in KivoSell for the production phone-login flow.

## Why this fits KivoSell

- Supabase Phone Auth supports `signInWithOtp({ phone })` and `verifyOtp({ phone, token, type: 'sms' })`; successful verification returns a real Supabase session.
- Supabase's Send SMS Hook receives the generated OTP and user phone number, so a custom provider can deliver that same OTP through WhatsApp.
- The Send SMS Hook is documented as available on Free and Pro plans.
- The existing KivoSell Meta WhatsApp sender already sends an authentication template using server-side Meta credentials.

References:
- https://supabase.com/docs/guides/auth/phone-login
- https://supabase.com/docs/guides/auth/auth-hooks/send-sms-hook
- https://supabase.com/docs/guides/auth/auth-hooks

## Target flow

1. Browser calls Supabase `auth.signInWithOtp({ phone: e164Phone })`.
2. Supabase Auth creates the OTP and invokes the configured Send SMS Hook.
3. Supabase signs the HTTP hook request using Standard Webhooks headers.
4. KivoSell server verifies the signature against the raw request body and checks timestamp freshness before trusting the payload.
5. KivoSell server sends `user.phone` and `sms.otp` through the existing Meta WhatsApp Cloud API sender.
6. Browser calls `auth.verifyOtp({ phone: e164Phone, token, type: 'sms' })`.
7. Only a returned Supabase session is accepted as authenticated. App routing must use the actual session/user, never the presence of a six-digit string alone.

## Implementation requirements

### Hook endpoint

- Add a dedicated endpoint such as `POST /api/auth/hooks/send-sms`.
- Preserve the exact raw request body for signature verification.
- Verify `webhook-id`, `webhook-timestamp`, and `webhook-signature` using the Standard Webhooks specification and constant-time signature comparison.
- Reject missing, invalid, stale, or malformed signatures before reading the OTP or calling Meta.
- Never log OTP values, hook secrets, Meta access tokens, or complete webhook payloads.
- Validate the payload shape and E.164 phone number.
- Reuse the existing Meta sender, but adapt it to accept the OTP supplied by Supabase. Do not generate another OTP.
- Return a JSON response with a 2xx status only after Meta confirms message acceptance. Return retryable 503/429 responses for transient provider failures, with a non-empty `Retry-After` header as required by Supabase's hook behavior.
- Keep hook secret and Meta credentials server-side only.

### Browser authentication

- Replace the custom `/api/auth/whatsapp/send-otp` + custom OTP verification path with Supabase `signInWithOtp` and `verifyOtp`.
- Do not pass a Meta-generated custom OTP to Supabase Auth.
- Use the returned `session` and `user` as the only success condition.
- Remove the simulated phone account-existence check from the production login decision.
- Do not route to Dashboard or permit RLS-backed data access without an actual Supabase session.
- Preserve email/password sign-in and existing team invite behavior.

### Provider and hook configuration

This is a dashboard operation and is intentionally not automated by a code change:
1. Enable Phone provider in Supabase Auth.
2. Configure the Send SMS Hook to the deployed KivoSell HTTPS endpoint.
3. Generate a dedicated Standard Webhooks secret in Auth > Hooks.
4. Add the hook secret to the KivoSell server environment (not Vite/client variables).
5. Confirm Meta WhatsApp authentication template name/language/components are approved and match the existing sender implementation.
6. Test with a dedicated test phone before enabling the new browser flow for all users.

## Rollout and safety gates

- Keep the new path behind a server/client feature flag until the hook is configured and verified.
- Do not enable automatic phone confirmation; Supabase must verify the OTP.
- Ensure Supabase Auth rate limits and CAPTCHA/bot protection are configured before broad rollout.
- Test signup, existing-user login, unknown phone, expired OTP, wrong OTP, resend cooldown, provider outage, and session refresh.
- Confirm RLS denies access when signed out and allows only the authenticated user's own records.
- Verify a successful phone login persists across reload and sign-out clears the session.
- Do not create a custom JWT, manually write `auth.users`, or mint sessions with a service-role key.
- Keep Truecaller separate until its real callback can be securely bound to a Supabase-supported identity/session flow.

## Current known blockers

- Supabase Phone provider / Send SMS Hook configuration has not yet been verified in the live project dashboard.
- The Meta sender credentials are currently read by the KivoSell server; they must remain server-side and be present in the deployment that hosts the hook endpoint.
- Existing KivoSell OTP and Truecaller challenge stores are in-memory. They must not be treated as the source of truth after the Supabase Phone Auth path is enabled.
- Current OTP success routing in `src/App.tsx` can advance based on a six-digit token without a Supabase session. This must be corrected in the implementation PR before production rollout.

## Non-goals

- No production database migration is required for the basic phone OTP session flow.
- No change to the Meta WhatsApp provider is required.
- This plan does not claim that the live hook or phone provider has been configured.
