# MealHrs

MealHrs is a responsive food discovery and ordering application for independent kitchens. Customers discover food through Reels, browse dishes and Meal Drops, and complete the current preview checkout. Vendors and Super Admins have separate operational dashboards.

The deployable application is `apps/web`: one Next.js app containing the frontend and `/api/v1/*` Route Handlers. It uses a hosted PostgreSQL database when `DATABASE_URL` is set; fixture-backed preview data remains available for the current UI.

## Run locally

Requirements: Node.js compatible with Next.js 16 and `pnpm 12.3.4`.

```bash
pnpm install
pnpm dev
```

Open the local URL printed by Next.js. Useful routes include `/discover`, `/vendor`, `/admin`, and `/api/v1/health`.

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

The Playwright runtime configuration uses port `3100`; see `apps/web/playwright.runtime.config.ts` before running E2E checks alongside another local service.

## Vercel deployment

Create one Vercel project from this repository and set its Root Directory to `apps/web`. Add `DATABASE_URL`, `PAYSTACK_SECRET_KEY`, and `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` in Vercel. Use a hosted PostgreSQL provider; do not rely on local PGlite storage in Vercel.

Run `pnpm --filter @mealhrs/web db:migrate` and `pnpm --filter @mealhrs/web db:seed` as controlled deployment/operations steps before serving the current fixture-backed persistent flows. Route Handlers never execute database DDL automatically.

## Documentation

- [Product and workflows](docs/product.md)
- [Architecture and project structure](docs/architecture.md)
- [Design system](docs/design-system.md)
- [Data, contracts, and business rules](docs/data-and-contracts.md)
- [Engineering standards](docs/engineering.md)
- [Implementation status and limitations](docs/implementation-status.md)
- [Development roadmap](docs/roadmap.md)

The approved static design reference remains in [`mockup/`](mockup/README.md). It is protected: implementation should follow it, not replace it.
