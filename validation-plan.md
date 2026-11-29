# MealHrs unified Next.js validation plan

Deploy one Vercel project with `apps/web` as its Root Directory. Configure `DATABASE_URL`, `PAYSTACK_SECRET_KEY`, and `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`. Run `pnpm --filter @mealhrs/web db:migrate` followed by `pnpm --filter @mealhrs/web db:seed` as controlled database operations.

`apps/web/src/server/api/route-matrix.ts` lists the 26 migrated endpoint behaviors. They are served through `/api/v1/[...segments]` and tested by `dispatcher.test.ts`.

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

Focused dispatcher tests cover the route matrix, checkout kill switch, exact-byte Paystack HMAC verification, invalid/missing signatures, and replay handling. The app does not require a second API URL or Fastify process.

Passing these checks validates unified deployment structure, not production commerce readiness: authentication, authorization, authoritative pricing, capacity reservations, real Paystack initialization, and durable operational mutations remain future work.
