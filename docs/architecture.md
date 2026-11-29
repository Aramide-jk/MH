# Application architecture

## Deployable application

`apps/web` is the sole deployable application. It is a Next.js 16 App Router application containing the customer, vendor, and administrator UI plus `/api/v1/*` Route Handlers. Deploy one Vercel project with `apps/web` as its Root Directory.

```text
apps/web/
  src/app/              Pages, layouts, and /api/v1 Route Handlers
  src/components/       Shells and reusable UI
  src/features/         Feature UI and tests
  src/lib/              Server Component composition and client state
  src/server/           Node-only DB client, schema, migrations, seed, API service
packages/domain/        Branded IDs and business entity types
packages/contracts/     Result type, schemas, repository interfaces
packages/mocks/         Preview fixtures
packages/ui/            Shared CSS design tokens
mockup/                 Approved static visual reference (protected)
```

## Data flow

```text
Server page/layout → AppRepositories → in-process server dispatcher → fixtures or PostgreSQL
Browser/external caller → /api/v1 Route Handler → in-process server dispatcher → PostgreSQL
Paystack webhook → /api/v1/payments/paystack/webhook → exact-byte HMAC validation
```

`src/lib/repositories.ts` is the Server Component composition point. It calls the integrated service directly rather than requesting a separately deployed API. Route Handlers are thin Node-runtime adapters around the same dispatcher.

## Persistence and operations

- `DATABASE_URL` enables PostgreSQL through a cached `pg` pool suitable for serverless invocation reuse.
- `pnpm --filter @mealhrs/web db:migrate` is controlled operations work; no page or Route Handler executes DDL automatically.
- The schema, migration, and seed entrypoints are under `src/server/db`.
- Fixture repositories remain for UI areas that do not yet have authoritative server mutations.

## Boundaries that remain

One-app deployment does not make preview behavior production-ready. Real sessions and authorization, authoritative pricing and capacity reservations, actual payment initialization, durable vendor/admin mutations, delivery operations, notifications, media storage, and auditable governance remain future work.
