# Customer Exterior Cleaning Campaign

These templates are Resend-ready HTML files for the existing-customer exterior-cleaning campaign.

## Quote Page

- Page: `/customer-exterior-cleaning/`
- Audience: Existing MAC Cleaning customers only.
- Offer: Annual gutter clearing + fascia/soffit cleaning bundle with 25% off.
- Payment copy rule: first clean is paid upfront; the monthly Annual Exterior Care Plan covers next year's annual gutter + fascia clean.

## Pricing Note

The campaign page uses a page-specific script at `js/customer-exterior.js`.

The external-service price table in that file intentionally mirrors the `STANDALONE` table in `js/main.js` so this customer-only page can stay isolated from the public/new-customer quote engine. If external-service prices change later, update both files together or extract the table into a shared helper.

## Resend Template Files

| Slug | File | Subject | Recommended segment |
|---|---|---|---|
| `customer-exterior-main-offer` | `email-templates/resend-ready/customer-exterior-main-offer.html` | Customer-only offer: 25% off your annual exterior clean | Active customers with no recent exterior-service booking |
| `customer-exterior-previous-service` | `email-templates/resend-ready/customer-exterior-previous-service.html` | Your annual exterior clean — now easier to keep on top of | Previous exterior-service customers |
| `customer-exterior-plan-repeat` | `email-templates/resend-ready/customer-exterior-plan-repeat.html` | Would you like us to keep this booked in yearly? | Repeat exterior-service customers most likely to want yearly care |
| `customer-exterior-post-clean-plan` | `email-templates/resend-ready/customer-exterior-post-clean-plan.html` | Would you like us to keep this booked in for next year? | Customers after this year's exterior clean is completed |
| `customer-exterior-reminder` | `email-templates/resend-ready/customer-exterior-reminder.html` | Just a reminder — customer exterior cleaning offer | Non-clickers or non-bookers after the first campaign email |

## Variables

- `{{ first_name }}`
- `{{ quote_form_link }}`
- `{{ unsubscribe_line }}`
- `{{ unsubscribe_url }}`
- `{{ monthly_price }}`
- `{{ plan_signup_link }}`

## Suggested Send Order

1. Previous exterior-service customers.
2. Active customers with no exterior-service history.
3. Follow-up to non-clickers or non-bookers.
4. Post-clean plan upsell.
5. Seasonal reminder.

## Import Notes

1. Create or update each Resend template using the slug above.
2. Use the subject stored in the table above.
3. Keep the HTML body exactly as provided unless the campaign system requires its own unsubscribe handling.
4. Build `quote_form_link` with URL params where useful:
   `https://maccleaning.uk/customer-exterior-cleaning/?first_name=...&last_name=...&email=...&phone=...&postcode=...&customer_ref=...&address=...`
5. Add UTM params to links for reporting, for example:
   `utm_source=resend&utm_medium=email&utm_campaign=customer_exterior_cleaning`

