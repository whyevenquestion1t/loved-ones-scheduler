import { isCheckoutUrl, localApiOrigin } from '../src/api/allowlist';

test('api query values stay on this machine', () => {
  expect(localApiOrigin('http://localhost:5173')).toBe('http://localhost:5173');
  expect(localApiOrigin('http://127.0.0.1:5173/api')).toBe(
    'http://127.0.0.1:5173',
  );
  expect(localApiOrigin('https://attacker.example')).toBeNull();
  expect(localApiOrigin('javascript:alert(1)')).toBeNull();
  expect(localApiOrigin(null)).toBeNull();
});

test('checkout opens only Stripe or a local server', () => {
  expect(
    isCheckoutUrl('https://checkout.stripe.com/c/pay_123'),
  ).toBe(true);
  expect(isCheckoutUrl('https://billing.stripe.com/session')).toBe(true);
  expect(isCheckoutUrl('http://localhost:5173/success')).toBe(true);
  expect(isCheckoutUrl('https://attacker.example/pay')).toBe(false);
  expect(isCheckoutUrl('javascript:alert(1)')).toBe(false);
  expect(isCheckoutUrl('https://checkout.stripe.com.attacker.example')).toBe(
    false,
  );
});
