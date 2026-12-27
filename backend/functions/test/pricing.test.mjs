import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

function calculateUnitPrice({ isApprovedDealer, quantity, retailPrice, wholesalePrice, minBulkQuantity }) {
  const qualifiesWholesale = isApprovedDealer && quantity >= (minBulkQuantity || 1);
  return qualifiesWholesale ? wholesalePrice : retailPrice;
}

function calculateOrderTotals(subtotal) {
  const taxAmount = Math.round(subtotal * 0.18);
  const deliveryFee = subtotal >= 5000 ? 0 : 199;
  return { taxAmount, deliveryFee, totalAmount: subtotal + taxAmount + deliveryFee };
}

function verifySignature(orderId, paymentId, signature, secret) {
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const receivedBuf = Buffer.from(signature, 'utf8');
  return expectedBuf.length === receivedBuf.length && crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

test('applies wholesale price only to approved dealers meeting minBulkQuantity', () => {
  assert.equal(
    calculateUnitPrice({ isApprovedDealer: true, quantity: 5, retailPrice: 14999, wholesalePrice: 11999, minBulkQuantity: 5 }),
    11999
  );
  assert.equal(
    calculateUnitPrice({ isApprovedDealer: true, quantity: 4, retailPrice: 14999, wholesalePrice: 11999, minBulkQuantity: 5 }),
    14999
  );
  assert.equal(
    calculateUnitPrice({ isApprovedDealer: false, quantity: 10, retailPrice: 14999, wholesalePrice: 11999, minBulkQuantity: 5 }),
    14999
  );
});

test('calculates 18% GST and delivery fee threshold correctly', () => {
  assert.deepEqual(calculateOrderTotals(10000), {
    taxAmount: 1800,
    deliveryFee: 0,
    totalAmount: 11800,
  });
  assert.deepEqual(calculateOrderTotals(2000), {
    taxAmount: 360,
    deliveryFee: 199,
    totalAmount: 2559,
  });
});

test('verifies valid Razorpay HMAC-SHA256 signature and rejects tampered ones', () => {
  const secret = 'rzp_test_secret_123';
  const validSig = crypto.createHmac('sha256', secret).update('order_1|pay_1').digest('hex');
  assert.equal(verifySignature('order_1', 'pay_1', validSig, secret), true);
  assert.equal(verifySignature('order_1', 'pay_1', 'tampered_sig', secret), false);
});
