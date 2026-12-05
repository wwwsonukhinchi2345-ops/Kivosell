import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeBusinessId } from '../server/paymentsDb.ts';
import { deriveMerchantBusinessId } from '../src/services/paymentsClient.ts';

test('normalizes business IDs by trimming and removing unsupported characters', () => {
  assert.equal(normalizeBusinessId('  biz_shop+91  '), 'biz_shop91');
  assert.equal(normalizeBusinessId('biz shop/one'), 'bizshopone');
  assert.equal(normalizeBusinessId(null), '');
  assert.equal(normalizeBusinessId(123), '');
});

test('derives the same phone-based business ID format used by the server', () => {
  const id = deriveMerchantBusinessId('+91 98765-43210', 'Example Shop');
  assert.equal(id, 'biz_+919876543210');
  assert.equal(normalizeBusinessId(id), 'biz_919876543210');
});

test('falls back to a normalized company name when no usable phone is present', () => {
  assert.equal(deriveMerchantBusinessId('', 'My Retail Shop'), 'biz_my-retail-shop');
  assert.equal(deriveMerchantBusinessId(undefined, ''), 'biz_default-merchant');
});
