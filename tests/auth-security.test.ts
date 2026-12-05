import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  getMetaGraphApiVersion,
  hashOtp,
  isAllowedTruecallerEndpoint,
  isValidE164Phone,
  isValidFlowMode,
  parseSupabaseSmsHookPayload,
  verifyOtpHash,
  verifyStandardWebhook,
} from '../server/authSecurity.ts';

test('accepts valid E.164 phone numbers and rejects malformed values', () => {
  assert.equal(isValidE164Phone('+919876543210'), true);
  assert.equal(isValidE164Phone(' +14155552671 '), true);
  assert.equal(isValidE164Phone('9876543210'), false);
  assert.equal(isValidE164Phone('+0123456789'), false);
  assert.equal(isValidE164Phone(null), false);
});

test('accepts only supported authentication flow modes', () => {
  assert.equal(isValidFlowMode('login'), true);
  assert.equal(isValidFlowMode('signup'), true);
  assert.equal(isValidFlowMode('recovery'), true);
  assert.equal(isValidFlowMode('admin'), false);
  assert.equal(isValidFlowMode(null), false);
});

test('OTP hashes verify only the matching code and salt', () => {
  const salt = crypto.randomBytes(16).toString('hex');
  const digest = hashOtp('123456', salt);
  assert.equal(verifyOtpHash('123456', salt, digest), true);
  assert.equal(verifyOtpHash('654321', salt, digest), false);
  assert.equal(verifyOtpHash('123456', 'different-salt', digest), false);
  assert.equal(verifyOtpHash('123456', salt, 'not-a-valid-digest'), false);
});

test('allows only HTTPS Truecaller hostnames', () => {
  assert.equal(isAllowedTruecallerEndpoint('https://api.truecaller.com/v1/profile'), true);
  assert.equal(isAllowedTruecallerEndpoint('https://truecaller.com/profile'), true);
  assert.equal(isAllowedTruecallerEndpoint('http://api.truecaller.com/profile'), false);
  assert.equal(isAllowedTruecallerEndpoint('https://truecaller.com.attacker.example/profile'), false);
  assert.equal(isAllowedTruecallerEndpoint('https://attacker.example/truecaller.com'), false);
  assert.equal(isAllowedTruecallerEndpoint('javascript:alert(1)'), false);
  assert.equal(isAllowedTruecallerEndpoint(null), false);
});


test('verifies Standard Webhooks signatures and rejects tampering or stale requests', () => {
  const rawBody = JSON.stringify({ user: { phone: '+919876543210' }, sms: { otp: '123456' } });
  const secretBytes = crypto.randomBytes(32);
  const secret = `v1,whsec_${secretBytes.toString('base64')}`;
  const id = 'msg_123';
  const timestamp = String(1_800_000_000);
  const signature = crypto.createHmac('sha256', secretBytes)
    .update(`${id}.${timestamp}.${rawBody}`)
    .digest('base64');
  const headers = {
    webhookId: id,
    webhookTimestamp: timestamp,
    webhookSignature: `v1,${signature}`,
  };

  assert.equal(verifyStandardWebhook(rawBody, headers, secret, 1_800_000_000), true);
  assert.equal(verifyStandardWebhook(rawBody + ' ', headers, secret, 1_800_000_000), false);
  assert.equal(verifyStandardWebhook(rawBody, headers, secret, 1_800_000_400), false);
  assert.equal(verifyStandardWebhook(rawBody, { ...headers, webhookId: '' }, secret, 1_800_000_000), false);
  assert.equal(verifyStandardWebhook(rawBody, headers, 'wrong-secret', 1_800_000_000), false);
});


test('accepts only well-formed Supabase SMS hook phone and OTP payloads', () => {
  assert.deepEqual(
    parseSupabaseSmsHookPayload({ user: { phone: '+919876543210' }, sms: { otp: '123456' } }),
    { phone: '+919876543210', otp: '123456' }
  );
  assert.deepEqual(
    parseSupabaseSmsHookPayload({ user: { phone: ' +14155552671 ' }, sms: { otp: '000001' } }),
    { phone: '+14155552671', otp: '000001' }
  );
  assert.equal(parseSupabaseSmsHookPayload(null), null);
  assert.equal(parseSupabaseSmsHookPayload({}), null);
  assert.equal(parseSupabaseSmsHookPayload({ user: { phone: '9876543210' }, sms: { otp: '123456' } }), null);
  assert.equal(parseSupabaseSmsHookPayload({ user: { phone: '+919876543210' }, sms: { otp: '12345' } }), null);
  assert.equal(parseSupabaseSmsHookPayload({ user: { phone: '+919876543210' }, sms: { otp: '12a456' } }), null);
});


test('phone signup and login require a matching Supabase WhatsApp session', async () => {
  const { hasMatchingPhoneAuthSession } = await import('../src/utils/phoneAuthSession.ts');
  assert.equal(hasMatchingPhoneAuthSession('whatsapp', '+919876543210', '+919876543210'), true);
  assert.equal(hasMatchingPhoneAuthSession('whatsapp', null, '+919876543210'), false);
  assert.equal(hasMatchingPhoneAuthSession('whatsapp', '+919876543211', '+919876543210'), false);
  assert.equal(hasMatchingPhoneAuthSession('truecaller', '+919876543210', '+919876543210'), false);
});


test('phone signup session must match the verified phone number', async () => {
  const { isValidPhoneSignupSession } = await import('../src/utils/phoneSignupSession.ts');
  assert.equal(isValidPhoneSignupSession('+919876543210', '+919876543210'), true);
  assert.equal(isValidPhoneSignupSession(null, '+919876543210'), false);
  assert.equal(isValidPhoneSignupSession('', '+919876543210'), false);
  assert.equal(isValidPhoneSignupSession('+919876543211', '+919876543210'), false);
});


test('validates configurable Meta Graph API versions and uses a safe fallback', () => {
  assert.equal(getMetaGraphApiVersion('v26.0'), 'v26.0');
  assert.equal(getMetaGraphApiVersion(' v25.0 '), 'v25.0');
  assert.equal(getMetaGraphApiVersion('v1.0'), 'v1.0');
  assert.equal(getMetaGraphApiVersion('v26'), 'v21.0');
  assert.equal(getMetaGraphApiVersion('https://attacker.example'), 'v21.0');
  assert.equal(getMetaGraphApiVersion(undefined), 'v21.0');
});
