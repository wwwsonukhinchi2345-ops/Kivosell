import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  hashOtp,
  isAllowedTruecallerEndpoint,
  isValidE164Phone,
  isValidFlowMode,
  verifyOtpHash,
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
