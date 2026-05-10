import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const quote = require('../js/customer-exterior.js');

const baseInput = {
  first_name: 'Sarah',
  last_name: 'Thompson',
  email: 'sarah@example.com',
  phone: '07123456789',
  address: '1 Test Street',
  postcode: 'LU2 7AA',
  customer_ref: 'SQ123',
  propertyType: 'house',
  build: 'semi',
  bedrooms: '3',
  services: { gutter: true, fascia: true, conservatory_roof: false },
  frequencies: { gutter: 'annual', fascia: 'annual', conservatory_roof: 'single' },
  booking_option: 'annual_plan',
  notes: 'Side gate access'
};

function calculate(overrides = {}) {
  return quote.calculateQuote({
    ...baseInput,
    ...overrides,
    services: { ...baseInput.services, ...(overrides.services || {}) },
    frequencies: { ...baseInput.frequencies, ...(overrides.frequencies || {}) }
  });
}

test('flat and bungalow annual gutter + fascia bundle totals £120 and £10/month', () => {
  for (const propertyType of ['flat', 'bungalow']) {
    const result = calculate({ propertyType, build: '', bedrooms: '1-2' });
    assert.equal(result.upfront_total, 120);
    assert.equal(result.monthly_price, 10);
  }
});

test('semi or terraced 3 bed annual gutter + fascia bundle totals £161.25 and £13.44/month', () => {
  const result = calculate();
  assert.equal(result.lineItems[0].discounted_price, 78.75);
  assert.equal(result.lineItems[1].discounted_price, 82.5);
  assert.equal(result.upfront_total, 161.25);
  assert.equal(result.monthly_price, 13.44);
});

test('detached 4 bed annual gutter + fascia bundle totals £217.50 and £18.13/month', () => {
  const result = calculate({ build: 'detached', bedrooms: '4' });
  assert.equal(result.upfront_total, 217.5);
  assert.equal(result.monthly_price, 18.13);
});

test('single annual gutter or fascia service gets 20%, not 25%', () => {
  const gutterOnly = calculate({ services: { gutter: true, fascia: false } });
  assert.equal(gutterOnly.lineItems[0].discount_percent, 20);
  assert.equal(gutterOnly.upfront_total, 84);

  const fasciaOnly = calculate({ services: { gutter: false, fascia: true } });
  assert.equal(fasciaOnly.lineItems[0].discount_percent, 20);
  assert.equal(fasciaOnly.upfront_total, 88);
});

test('annual gutter + annual fascia applies 25% to both services', () => {
  const result = calculate();
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [25, 25]);
});

test('conservatory roof frequency discounts match campaign rules', () => {
  const services = { gutter: false, fascia: false, conservatory_roof: true };
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'annual' } }).upfront_total, 81);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'six_monthly' } }).upfront_total, 72);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'quarterly' } }).upfront_total, 67.5);
});

test('submission payload includes customer exterior campaign fields', () => {
  const result = calculate();
  const payload = quote.buildPayload(baseInput, result, {
    utm_source: 'resend',
    utm_medium: 'email',
    utm_campaign: 'customer_exterior_cleaning'
  });

  assert.equal(payload.lead_type, 'existing_customer_exterior_cleaning');
  assert.equal(payload.source, 'customer_exterior_quote_form');
  assert.equal(payload.customer_ref, 'SQ123');
  assert.equal(payload.upfront_total, 161.25);
  assert.equal(payload.monthly_plan_interested, true);
  assert.equal(payload.monthly_price, 13.44);
  assert.equal(payload.extras.plan_note, quote.PLAN_NOTE);
  assert.equal(payload.utm_campaign, 'customer_exterior_cleaning');
});
