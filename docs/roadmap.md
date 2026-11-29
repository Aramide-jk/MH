# Development roadmap

## Completed deployment consolidation

The product now has one Next.js deployment target: `apps/web`. The former separate Fastify API is superseded by `/api/v1/*` Route Handlers and server-only modules inside that app. Use one Vercel project and hosted PostgreSQL.

## Next production milestones

1. Add authenticated customer, vendor, and admin sessions with server-side role checks.
2. Make catalogue, vendor, delivery, and address mutations durable and authorized.
3. Recalculate checkout pricing server-side; enforce availability, delivery, cutoffs, and Meal Drop reservations transactionally.
4. Replace synthetic payment initialization with Paystack API calls, verified webhooks, refunds, and settlement boundaries.
5. Add media, notifications, delivery operations, observability, and immutable audit events.

The existing UI remains a preview until those server-side protections exist.
