/*
  Existing-customer exterior cleaning quote form.
  The external-service price table below intentionally mirrors js/main.js STANDALONE
  so this campaign page can stay isolated from the public quote engine.
*/
(function initCustomerExterior(root) {
  const QUOTE_ENDPOINT = '/webhook/mac-quote-delivered';
  const SOURCE = 'customer_exterior_quote_form';

  const SERVICES = {
    gutter: {
      label: 'Gutter clearing',
      payloadLabel: 'Gutter Clearing',
      prices: {
        flat: 80,
        bungalow: 80,
        'semi_1-2': 95,
        semi_3: 105,
        semi_4: 115,
        detached_3: 125,
        detached_4: 140,
        'detached_5+': 160
      }
    },
    fascia: {
      label: 'Fascia & soffit cleaning',
      payloadLabel: 'Fascia & Soffit Cleaning',
      prices: {
        flat: 80,
        bungalow: 80,
        'semi_1-2': 95,
        semi_3: 110,
        semi_4: 120,
        detached_3: 130,
        detached_4: 150,
        'detached_5+': 170
      }
    },
    conservatory_roof: {
      label: 'Conservatory roof cleaning',
      payloadLabel: 'Conservatory Roof Cleaning',
      prices: {
        '1-2': 70,
        '3': 90,
        '4': 110,
        '5+': 130
      }
    }
  };

  const FREQUENCY_LABELS = {
    single: 'One-off',
    annual: 'Annual',
    six_monthly: 'Every 6 months',
    quarterly: 'Quarterly'
  };

  const PLAN_NOTE = 'First clean paid upfront. Monthly plan covers next year\'s annual gutter + fascia clean.';

  function money(value) {
    const number = Number(value) || 0;
    return `£${number.toFixed(2)}`;
  }

  function roundPence(value) {
    return Math.round((Number(value) || 0) * 100) / 100;
  }

  function getPriceBand(input) {
    if (input.propertyType === 'flat' || input.propertyType === 'bungalow') {
      return input.propertyType;
    }

    const build = input.build === 'detached' ? 'detached' : 'semi';
    if (input.bedrooms === '1-2') return `${build}_1-2`;
    if (input.bedrooms === '5+') return `${build}_5+`;
    return `${build}_${input.bedrooms}`;
  }

  function getBasePrice(serviceKey, input) {
    const service = SERVICES[serviceKey];
    if (!service) return null;
    if (serviceKey === 'conservatory_roof') {
      return service.prices[input.bedrooms] ?? null;
    }
    return service.prices[getPriceBand(input)] ?? null;
  }

  function getDiscountRate(serviceKey, frequency, selected) {
    const hasAnnualBundle = selected.gutter?.frequency === 'annual'
      && selected.fascia?.frequency === 'annual';

    if ((serviceKey === 'gutter' || serviceKey === 'fascia') && frequency === 'annual') {
      return hasAnnualBundle ? 0.25 : 0.20;
    }

    if (serviceKey === 'conservatory_roof') {
      if (frequency === 'annual') return 0.10;
      if (frequency === 'six_monthly') return 0.20;
      if (frequency === 'quarterly') return 0.25;
    }

    return 0;
  }

  function getSelectedServices(input) {
    const selected = {};
    if (input.services.gutter) selected.gutter = { frequency: input.frequencies.gutter || 'annual' };
    if (input.services.fascia) selected.fascia = { frequency: input.frequencies.fascia || 'annual' };
    if (input.services.conservatory_roof) {
      selected.conservatory_roof = { frequency: input.frequencies.conservatory_roof || 'single' };
    }
    return selected;
  }

  function calculateQuote(input) {
    const selected = getSelectedServices(input);
    const lineItems = [];
    let hasManualPrice = false;

    Object.entries(selected).forEach(([serviceKey, detail]) => {
      const basePrice = getBasePrice(serviceKey, input);
      if (typeof basePrice !== 'number') {
        hasManualPrice = true;
        lineItems.push({
          service_key: serviceKey,
          service: SERVICES[serviceKey].payloadLabel,
          frequency: detail.frequency,
          frequency_label: FREQUENCY_LABELS[detail.frequency],
          base_price: null,
          discount_rate: null,
          discount_amount: null,
          discounted_price: null,
          manual_price_required: true
        });
        return;
      }

      const discountRate = getDiscountRate(serviceKey, detail.frequency, selected);
      const discountAmount = roundPence(basePrice * discountRate);
      const discountedPrice = roundPence(basePrice - discountAmount);
      lineItems.push({
        service_key: serviceKey,
        service: SERVICES[serviceKey].payloadLabel,
        frequency: detail.frequency,
        frequency_label: FREQUENCY_LABELS[detail.frequency],
        base_price: basePrice,
        discount_rate: discountRate,
        discount_percent: Math.round(discountRate * 100),
        discount_amount: discountAmount,
        discounted_price: discountedPrice,
        manual_price_required: false
      });
    });

    const upfrontTotal = roundPence(lineItems.reduce((sum, item) => sum + (item.discounted_price || 0), 0));
    const planEligible = selected.gutter?.frequency === 'annual'
      && selected.fascia?.frequency === 'annual'
      && !hasManualPrice;
    const bundleItems = lineItems.filter((item) => ['gutter', 'fascia'].includes(item.service_key));
    const annualBundleTotal = roundPence(bundleItems.reduce((sum, item) => sum + (item.discounted_price || 0), 0));
    const monthlyPrice = planEligible ? roundPence(annualBundleTotal / 12) : null;

    return {
      lineItems,
      selected_service_count: lineItems.length,
      upfront_total: upfrontTotal,
      plan_eligible: planEligible,
      monthly_price: monthlyPrice,
      manual_price_required: hasManualPrice,
      plan_note: PLAN_NOTE
    };
  }

  function getUtmParams(params) {
    return {
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_content: params.get('utm_content') || '',
      utm_term: params.get('utm_term') || ''
    };
  }

  function track(eventName, detail) {
    if (typeof root.gtag === 'function') {
      root.gtag('event', eventName, detail || {});
    }
    root.dataLayer = root.dataLayer || [];
    root.dataLayer.push({ event: eventName, ...(detail || {}) });
  }

  function readForm(form) {
    const data = new FormData(form);
    return {
      first_name: String(data.get('first_name') || '').trim(),
      last_name: String(data.get('last_name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      address: String(data.get('address') || '').trim(),
      postcode: String(data.get('postcode') || '').trim().toUpperCase(),
      customer_ref: String(data.get('customer_ref') || '').trim(),
      propertyType: String(data.get('property_type') || 'house'),
      build: String(data.get('build') || 'semi'),
      bedrooms: String(data.get('bedrooms') || '3'),
      services: {
        gutter: Boolean(data.get('service_gutter')),
        fascia: Boolean(data.get('service_fascia')),
        conservatory_roof: Boolean(data.get('service_conservatory_roof'))
      },
      frequencies: {
        gutter: String(data.get('frequency_gutter') || 'annual'),
        fascia: String(data.get('frequency_fascia') || 'annual'),
        conservatory_roof: String(data.get('frequency_conservatory_roof') || 'single')
      },
      booking_option: String(data.get('booking_option') || 'this_year_only'),
      notes: String(data.get('notes') || '').trim()
    };
  }

  function validate(input) {
    if (!input.first_name) return 'Please enter your first name.';
    if (!input.last_name) return 'Please enter your last name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) return 'Please enter a valid email address.';
    if (input.phone.replace(/\D/g, '').length < 10) return 'Please enter a valid phone number.';
    if (!input.address) return 'Please enter your address.';
    if (!/^[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}$/i.test(input.postcode)) return 'Please enter a valid UK postcode.';
    if (!Object.values(input.services).some(Boolean)) return 'Please choose at least one exterior cleaning service.';
    return '';
  }

  function buildPayload(input, quote, utm) {
    const selectedNames = quote.lineItems.map((item) => item.service);
    const monthlyPlanInterested = input.booking_option === 'annual_plan' && quote.plan_eligible;

    return {
      lead_type: 'existing_customer_exterior_cleaning',
      source: SOURCE,
      source_page: root.location?.pathname || '/customer-exterior-cleaning/',
      status: 'requested',
      type: 'oneoff',
      quote_kind: 'oneoff',
      customer_ref: input.customer_ref,
      name: `${input.first_name} ${input.last_name}`.trim(),
      first_name: input.first_name,
      last_name: input.last_name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      postcode: input.postcode,
      property_type: input.propertyType,
      build_type: input.propertyType === 'house' ? input.build : '',
      bedrooms: input.bedrooms,
      services: selectedNames.join(', '),
      service_requested: selectedNames.join(', '),
      selected_services: quote.lineItems,
      selected_frequencies: Object.fromEntries(
        quote.lineItems.map((item) => [item.service_key, item.frequency])
      ),
      base_prices: Object.fromEntries(
        quote.lineItems.map((item) => [item.service_key, item.base_price])
      ),
      discounts: Object.fromEntries(
        quote.lineItems.map((item) => [item.service_key, {
          rate: item.discount_rate,
          percent: item.discount_percent || 0,
          amount: item.discount_amount
        }])
      ),
      upfront_total: quote.upfront_total,
      total: quote.upfront_total,
      price_per_clean: quote.upfront_total,
      monthly_plan_interested: monthlyPlanInterested,
      monthly_price: monthlyPlanInterested ? quote.monthly_price : null,
      manual_price_required: quote.manual_price_required,
      notes: input.notes,
      extras: {
        lead_type: 'existing_customer_exterior_cleaning',
        source: SOURCE,
        customer_ref: input.customer_ref,
        annual_exterior_care_plan_interested: monthlyPlanInterested,
        monthly_price: monthlyPlanInterested ? quote.monthly_price : null,
        plan_note: PLAN_NOTE,
        selected_services: quote.lineItems,
        upfront_total: quote.upfront_total,
        notes: input.notes,
        ...utm
      },
      ...utm
    };
  }

  function formatServiceRow(item) {
    if (item.manual_price_required) {
      return `
        <div class="customer-exterior-summary-row">
          <span>${item.service}<small>${item.frequency_label} · manual confirmation needed</small></span>
          <strong>Confirm</strong>
        </div>`;
    }

    const saving = item.discount_percent
      ? `<small>${item.discount_percent}% customer saving · ${money(item.discount_amount)} off</small>`
      : `<small>${item.frequency_label}</small>`;

    const price = item.discount_amount > 0
      ? `<del>${money(item.base_price)}</del><strong>${money(item.discounted_price)}</strong>`
      : `<strong>${money(item.discounted_price)}</strong>`;

    return `
      <div class="customer-exterior-summary-row">
        <span>${item.service}<small>${item.frequency_label}</small>${saving}</span>
        <span>${price}</span>
      </div>`;
  }

  function renderSummary(summaryBody, input, quote) {
    if (!quote.lineItems.length) {
      summaryBody.innerHTML = '<p class="customer-exterior-empty">Choose at least one exterior service to see your customer price.</p>';
      return;
    }

    const planHtml = quote.plan_eligible
      ? `<div class="customer-exterior-monthly"><span>Annual Exterior Care Plan</span><strong>${money(quote.monthly_price)}/month</strong>First clean paid upfront. Monthly plan covers next year&apos;s annual gutter + fascia clean.</div>`
      : '';

    const manualHtml = quote.manual_price_required
      ? '<p class="customer-exterior-footnote">One of these selections needs manual confirmation because there is no exact exterior-service price band for that property combination.</p>'
      : '';

    summaryBody.innerHTML = `
      <div class="customer-exterior-total">
        <span>Upfront price for this clean</span>
        <strong>${quote.manual_price_required ? 'Confirm' : money(quote.upfront_total)}</strong>
      </div>
      <div class="customer-exterior-summary-list">
        ${quote.lineItems.map(formatServiceRow).join('')}
      </div>
      ${planHtml}
      ${manualHtml}
      <p class="customer-exterior-footnote">${PLAN_NOTE}</p>`;
  }

  function renderSuccess(form, summaryBody, input, quote) {
    form.innerHTML = `
      <div class="customer-exterior-success">
        <h2>Thanks — your customer exterior cleaning request has been received.</h2>
        <p>We&apos;ll confirm your booking before any work is carried out.</p>
      </div>`;

    const monthlyHtml = input.booking_option === 'annual_plan' && quote.plan_eligible
      ? `<div class="customer-exterior-monthly"><span>Annual Exterior Care Plan selected</span><strong>${money(quote.monthly_price)}/month</strong>This covers next year&apos;s annual gutter + fascia clean.</div>`
      : '';

    summaryBody.innerHTML = `
      <div class="customer-exterior-total">
        <span>Requested upfront total</span>
        <strong>${quote.manual_price_required ? 'Confirm' : money(quote.upfront_total)}</strong>
      </div>
      <div class="customer-exterior-summary-list">${quote.lineItems.map(formatServiceRow).join('')}</div>
      ${monthlyHtml}
      <p class="customer-exterior-footnote">We&apos;ll confirm your booking before any work is carried out.</p>`;
  }

  function setError(errorEl, message) {
    errorEl.textContent = message;
    errorEl.hidden = !message;
  }

  function updateServiceCards(form) {
    form.querySelectorAll('[data-service-card]').forEach((card) => {
      const key = card.getAttribute('data-service-card');
      const checkbox = form.elements[`service_${key}`];
      card.classList.toggle('is-selected', Boolean(checkbox?.checked));
      const select = form.elements[`frequency_${key}`];
      if (select) select.disabled = !checkbox?.checked;
    });
  }

  function updateBuildVisibility(form) {
    const propertyType = String(new FormData(form).get('property_type') || 'house');
    const buildChoices = root.document.getElementById('buildChoices');
    if (!buildChoices) return;
    buildChoices.hidden = propertyType !== 'house';
  }

  function updatePlanEligibility(form, quote) {
    const card = root.document.getElementById('carePlanCard');
    const note = root.document.getElementById('planEligibilityNote');
    const planInput = form.elements.booking_option?.value === 'annual_plan'
      ? form.querySelector('input[name="booking_option"][value="annual_plan"]')
      : null;

    if (!card || !note) return;

    card.classList.toggle('is-disabled', !quote.plan_eligible);
    const input = card.querySelector('input');
    if (input) input.disabled = !quote.plan_eligible;
    if (!quote.plan_eligible && planInput) {
      const thisYearInput = form.querySelector('input[name="booking_option"][value="this_year_only"]');
      if (thisYearInput) thisYearInput.checked = true;
    }
    note.textContent = quote.plan_eligible
      ? PLAN_NOTE
      : 'The monthly Annual Exterior Care Plan is only available when annual gutter clearing and annual fascia/soffit cleaning are selected together.';
  }

  function applyUrlPrefill(form) {
    const params = new URLSearchParams(root.location?.search || '');
    const prefillKeys = ['first_name', 'last_name', 'email', 'phone', 'postcode', 'customer_ref', 'address'];
    prefillKeys.forEach((name) => {
      const value = params.get(name);
      if (value && form.elements[name]) form.elements[name].value = value;
    });
    if (root.history?.replaceState && root.location?.search) {
      const cleaned = new URLSearchParams(root.location.search);
      let changed = false;
      prefillKeys.forEach((name) => {
        if (cleaned.has(name)) {
          cleaned.delete(name);
          changed = true;
        }
      });
      if (changed) {
        const query = cleaned.toString();
        const nextUrl = `${root.location.pathname}${query ? `?${query}` : ''}${root.location.hash || ''}`;
        root.history.replaceState({}, root.document.title, nextUrl);
      }
    }
    return params;
  }

  function init() {
    const nav = root.document.getElementById('nav');
    const navToggle = root.document.getElementById('navToggle');
    const mobileMenu = root.document.getElementById('mobileMenu');
    if (navToggle && mobileMenu) {
      navToggle.addEventListener('click', () => {
        navToggle.classList.toggle('open');
        mobileMenu.classList.toggle('open');
      });
      mobileMenu.querySelectorAll('a').forEach((link) => {
        link.addEventListener('click', () => {
          navToggle.classList.remove('open');
          mobileMenu.classList.remove('open');
        });
      });
    }
    if (nav) {
      root.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', (root.scrollY || 0) > 80);
      }, { passive: true });
    }

    const form = root.document.getElementById('customerExteriorForm');
    const summaryBody = root.document.getElementById('customerExteriorSummaryBody');
    const errorEl = root.document.getElementById('customerExteriorError');
    const bundlePreset = root.document.getElementById('bundlePreset');
    const calculateButton = root.document.getElementById('calculateExteriorQuote');
    const submitButton = root.document.getElementById('submitExteriorQuote');

    if (!form || !summaryBody || !errorEl) return;

    const params = applyUrlPrefill(form);
    const utm = getUtmParams(params);
    let latestInput = readForm(form);
    let latestQuote = calculateQuote(latestInput);
    let calculated = false;

    function refresh() {
      latestInput = readForm(form);
      latestQuote = calculateQuote(latestInput);
      updateServiceCards(form);
      updateBuildVisibility(form);
      updatePlanEligibility(form, latestQuote);
      renderSummary(summaryBody, latestInput, latestQuote);
      submitButton.disabled = false;
    }

    bundlePreset?.addEventListener('click', () => {
      form.elements.service_gutter.checked = true;
      form.elements.service_fascia.checked = true;
      form.elements.frequency_gutter.value = 'annual';
      form.elements.frequency_fascia.value = 'annual';
      refresh();
      track('select_annual_exterior_plan', { source: SOURCE });
    });

    form.addEventListener('input', () => {
      setError(errorEl, '');
      refresh();
    });
    form.addEventListener('change', () => {
      setError(errorEl, '');
      refresh();
      if (readForm(form).booking_option === 'annual_plan') {
        track('select_annual_exterior_plan', { source: SOURCE });
      }
    });

    calculateButton?.addEventListener('click', () => {
      const message = validate(readForm(form));
      if (message) {
        setError(errorEl, message);
        return;
      }
      calculated = true;
      refresh();
      track('calculate_customer_exterior_quote', {
        source: SOURCE,
        upfront_total: latestQuote.upfront_total,
        monthly_price: latestQuote.monthly_price
      });
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const input = readForm(form);
      const message = validate(input);
      if (message) {
        setError(errorEl, message);
        return;
      }

      latestInput = input;
      latestQuote = calculateQuote(input);
      if (!calculated) {
        track('calculate_customer_exterior_quote', {
          source: SOURCE,
          upfront_total: latestQuote.upfront_total,
          monthly_price: latestQuote.monthly_price
        });
      }

      const payload = buildPayload(input, latestQuote, utm);
      submitButton.disabled = true;
      submitButton.textContent = 'Sending request...';
      setError(errorEl, '');

      try {
        const response = await fetch(QUOTE_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(data.error || `Request failed with ${response.status}`);
        }
        renderSuccess(form, summaryBody, input, latestQuote);
        track('submit_customer_exterior_quote', {
          source: SOURCE,
          upfront_total: latestQuote.upfront_total,
          monthly_plan_interested: payload.monthly_plan_interested,
          monthly_price: payload.monthly_price
        });
      } catch (error) {
        submitButton.disabled = false;
        submitButton.textContent = 'Request this exterior clean';
        setError(errorEl, 'Sorry, we could not send that automatically. Please call 01582 858 588 or try again in a moment.');
        // Keep the technical detail in console for debugging without exposing it to customers.
        console.error('[MAC] Customer exterior request failed:', error);
      }
    });

    refresh();
    track('view_customer_exterior_quote', { source: SOURCE });
  }

  const api = {
    SERVICES,
    FREQUENCY_LABELS,
    PLAN_NOTE,
    money,
    getPriceBand,
    getBasePrice,
    getDiscountRate,
    calculateQuote,
    buildPayload
  };

  root.MACCustomerExterior = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (root.document) {
    if (root.document.readyState === 'loading') {
      root.document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
