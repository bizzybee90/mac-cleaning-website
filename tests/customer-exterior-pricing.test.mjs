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

test('flat and bungalow 6-monthly gutter + fascia bundle totals £120 and £20/month', () => {
  for (const propertyType of ['flat', 'bungalow']) {
    const result = calculate({
      propertyType,
      build: '',
      bedrooms: '1-2',
      frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' }
    });
    assert.equal(result.upfront_total, 120);
    assert.equal(result.annualised_plan_total, 240);
    assert.equal(result.monthly_price, 20);
  }
});

test('semi or terraced 3 bed annual gutter + fascia bundle totals £161.25 and £13.44/month', () => {
  const result = calculate();
  assert.equal(result.lineItems[0].discounted_price, 78.75);
  assert.equal(result.lineItems[1].discounted_price, 82.5);
  assert.equal(result.upfront_total, 161.25);
  assert.equal(result.monthly_price, 13.44);
});

test('semi or terraced 3 bed 6-monthly gutter + fascia bundle totals £161.25 and £26.88/month', () => {
  const result = calculate({ frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' } });
  assert.equal(result.lineItems[0].discounted_price, 78.75);
  assert.equal(result.lineItems[1].discounted_price, 82.5);
  assert.equal(result.upfront_total, 161.25);
  assert.equal(result.annualised_plan_total, 322.5);
  assert.equal(result.monthly_price, 26.88);
});

test('detached 4 bed annual gutter + fascia bundle totals £217.50 and £18.13/month', () => {
  const result = calculate({ build: 'detached', bedrooms: '4' });
  assert.equal(result.upfront_total, 217.5);
  assert.equal(result.monthly_price, 18.13);
});

test('detached 4 bed 6-monthly gutter + fascia bundle totals £217.50 and £36.25/month', () => {
  const result = calculate({
    build: 'detached',
    bedrooms: '4',
    frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' }
  });
  assert.equal(result.upfront_total, 217.5);
  assert.equal(result.annualised_plan_total, 435);
  assert.equal(result.monthly_price, 36.25);
});

test('single annual or 6-monthly gutter service gets 20%, not 25%', () => {
  const gutterOnly = calculate({ services: { gutter: true, fascia: false } });
  assert.equal(gutterOnly.lineItems[0].discount_percent, 20);
  assert.equal(gutterOnly.upfront_total, 84);

  const gutterOnlySixMonthly = calculate({
    services: { gutter: true, fascia: false },
    frequencies: { gutter: 'six_monthly' }
  });
  assert.equal(gutterOnlySixMonthly.lineItems[0].discount_percent, 20);
  assert.equal(gutterOnlySixMonthly.upfront_total, 84);
});

test('single annual or 6-monthly fascia service gets 20%, not 25%', () => {
  const fasciaOnly = calculate({ services: { gutter: false, fascia: true } });
  assert.equal(fasciaOnly.lineItems[0].discount_percent, 20);
  assert.equal(fasciaOnly.upfront_total, 88);

  const fasciaOnlySixMonthly = calculate({
    services: { gutter: false, fascia: true },
    frequencies: { fascia: 'six_monthly' }
  });
  assert.equal(fasciaOnlySixMonthly.lineItems[0].discount_percent, 20);
  assert.equal(fasciaOnlySixMonthly.upfront_total, 88);
});

test('annual gutter + annual fascia applies 25% to both services', () => {
  const result = calculate();
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [25, 25]);
});

test('6-monthly gutter + 6-monthly fascia applies 25% to both services', () => {
  const result = calculate({ frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' } });
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [25, 25]);
  assert.equal(result.bundle_schedule, 'six_monthly');
});

test('mixed annual and 6-monthly gutter + fascia uses individual 20% discounts', () => {
  const result = calculate({ frequencies: { gutter: 'annual', fascia: 'six_monthly' } });
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [20, 20]);
  assert.equal(result.plan_eligible, false);
  assert.equal(result.monthly_price, null);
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
  assert.equal(payload.bundle_schedule, 'annual');
  assert.equal(payload.bundle_frequency_label, 'Annual');
  assert.equal(payload.extras.plan_note, result.plan_note);
  assert.equal(payload.utm_campaign, 'customer_exterior_cleaning');
});

test('submission payload captures 6-monthly bundle schedule and annualised plan total', () => {
  const input = {
    ...baseInput,
    frequencies: { ...baseInput.frequencies, gutter: 'six_monthly', fascia: 'six_monthly' }
  };
  const result = quote.calculateQuote(input);
  const payload = quote.buildPayload(input, result, {});

  assert.equal(payload.bundle_schedule, 'six_monthly');
  assert.equal(payload.bundle_frequency_label, 'Every 6 months');
  assert.equal(payload.upfront_total, 161.25);
  assert.equal(payload.annualised_plan_total, 322.5);
  assert.equal(payload.monthly_price, 26.88);
  assert.equal(payload.selected_frequencies.gutter, 'six_monthly');
  assert.equal(payload.selected_frequencies.fascia, 'six_monthly');
});
