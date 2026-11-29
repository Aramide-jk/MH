# Implementation status and limitations

MealHrs is one Next.js application under `apps/web`. Its pages and `/api/v1/*` handlers deploy together to one Vercel project.

| Area | Status | Notes |
| --- | --- | --- |
| Customer, vendor, and admin UI | Implemented / preview | Existing role surfaces, fixtures, and local interaction state remain intact. |
| Integrated API | Implemented | One Node-runtime Route Handler dispatches the health, discovery, catalogue, delivery, commerce, account, vendor, and admin endpoint set. |
| PostgreSQL support | Implemented | Schema, migration, seed, and a cached serverless pool live inside `apps/web`. A hosted database is required on Vercel. |
| Checkout and Paystack webhook | Preview integration | Checkout/order creation and webhook signature/replay handling exist, but pricing, identity, and actual Paystack transaction initialization are not authoritative yet. |

## Known limitations

- No customer authentication, session validation, or vendor/admin authorization exists.
- Checkout does not yet reload authoritative pricing, reserve Meal Drop capacity, or call Paystack to initialize a real charge.
- Most menu, delivery, vendor, social, and admin actions remain fixture-backed or local preview state.
- The kill switch and payment-webhook replay records persist when `DATABASE_URL` is configured, but neither endpoint has administrator authorization yet.
- Cart/payment-preview browser persistence is local; it is not cart synchronization.

Do not represent preview capabilities as production payment, fulfilment, access control, payout, or audit operations.
