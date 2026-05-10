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

test('flat and bungalow annual gutter + fascia recurring clean totals £128 and £10.67/month', () => {
  for (const propertyType of ['flat', 'bungalow']) {
    const result = calculate({ propertyType, build: '', bedrooms: '1-2' });
    assert.equal(result.upfront_total, 128);
    assert.equal(result.monthly_price, 10.67);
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

test('semi or terraced 3 bed annual gutter + fascia recurring clean totals £172 and £14.33/month', () => {
  const result = calculate();
  assert.equal(result.lineItems[0].discounted_price, 84);
  assert.equal(result.lineItems[1].discounted_price, 88);
  assert.equal(result.upfront_total, 172);
  assert.equal(result.monthly_price, 14.33);
});

test('semi or terraced 3 bed 6-monthly gutter + fascia bundle totals £161.25 and £26.88/month', () => {
  const result = calculate({ frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' } });
  assert.equal(result.lineItems[0].discounted_price, 78.75);
  assert.equal(result.lineItems[1].discounted_price, 82.5);
  assert.equal(result.upfront_total, 161.25);
  assert.equal(result.annualised_plan_total, 322.5);
  assert.equal(result.monthly_price, 26.88);
});

test('detached 4 bed annual gutter + fascia recurring clean totals £232 and £19.33/month', () => {
  const result = calculate({ build: 'detached', bedrooms: '4' });
  assert.equal(result.upfront_total, 232);
  assert.equal(result.monthly_price, 19.33);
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

test('single annual gutter service gets 20% and 6-monthly gets 25%', () => {
  const gutterOnly = calculate({ services: { gutter: true, fascia: false } });
  assert.equal(gutterOnly.lineItems[0].discount_percent, 20);
  assert.equal(gutterOnly.upfront_total, 84);
  assert.equal(gutterOnly.monthly_price, 7);

  const gutterOnlySixMonthly = calculate({
    services: { gutter: true, fascia: false },
    frequencies: { gutter: 'six_monthly' }
  });
  assert.equal(gutterOnlySixMonthly.lineItems[0].discount_percent, 25);
  assert.equal(gutterOnlySixMonthly.upfront_total, 78.75);
  assert.equal(gutterOnlySixMonthly.monthly_price, 13.13);
});

test('single annual fascia service gets 20% and 6-monthly gets 25%', () => {
  const fasciaOnly = calculate({ services: { gutter: false, fascia: true } });
  assert.equal(fasciaOnly.lineItems[0].discount_percent, 20);
  assert.equal(fasciaOnly.upfront_total, 88);
  assert.equal(fasciaOnly.monthly_price, 7.33);

  const fasciaOnlySixMonthly = calculate({
    services: { gutter: false, fascia: true },
    frequencies: { fascia: 'six_monthly' }
  });
  assert.equal(fasciaOnlySixMonthly.lineItems[0].discount_percent, 25);
  assert.equal(fasciaOnlySixMonthly.upfront_total, 82.5);
  assert.equal(fasciaOnlySixMonthly.monthly_price, 13.75);
});

test('annual gutter + annual fascia applies 20% to both services', () => {
  const result = calculate();
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [20, 20]);
});

test('6-monthly gutter + 6-monthly fascia applies 25% to both services', () => {
  const result = calculate({ frequencies: { gutter: 'six_monthly', fascia: 'six_monthly' } });
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [25, 25]);
  assert.equal(result.bundle_schedule, 'six_monthly');
});

test('mixed annual and 6-monthly gutter + fascia keeps service-level recurring discounts', () => {
  const result = calculate({ frequencies: { gutter: 'annual', fascia: 'six_monthly' } });
  assert.deepEqual(result.lineItems.map((item) => item.discount_percent), [20, 25]);
  assert.equal(result.plan_eligible, true);
  assert.equal(result.monthly_price, 20.75);
});

test('conservatory roof recurring discounts match updated campaign rules', () => {
  const services = { gutter: false, fascia: false, conservatory_roof: true };
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'annual' } }).upfront_total, 72);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'annual' } }).monthly_price, 6);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'six_monthly' } }).upfront_total, 67.5);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'six_monthly' } }).monthly_price, 11.25);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'quarterly' } }).upfront_total, 67.5);
  assert.equal(calculate({ services, frequencies: { conservatory_roof: 'quarterly' } }).monthly_price, 22.5);
});

test('one-off services do not create a monthly plan option', () => {
  const result = calculate({
    frequencies: { gutter: 'single', fascia: 'single' }
  });
  assert.equal(result.plan_eligible, false);
  assert.equal(result.monthly_price, null);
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
  assert.equal(payload.upfront_total, 172);
  assert.equal(payload.monthly_plan_interested, true);
  assert.equal(payload.monthly_price, 14.33);
  assert.equal(payload.bundle_schedule, 'annual');
  assert.equal(payload.bundle_frequency_label, 'Annual');
  assert.equal(payload.monthly_plan_services.length, 2);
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
