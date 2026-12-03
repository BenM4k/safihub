# Production `instant()` Rig — SafiHub

## Production Build & Server

- **Build with testing API exposed (local verification only — never in production):**
  ```bash
  EXPOSE_TESTING_API=1 pnpm build
  ```
- **Start production server on port 3000:**
  - Before starting, ensure no previous listener owns port `3000` (`fuser -k 3000/tcp` or stop the previous daemon task).
  ```bash
  EXPOSE_TESTING_API=1 pnpm start --port 3000
  ```
- **Next.js config gating:** `next.config.ts` sets `experimental.exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1"` alongside `cacheComponents: true` and `partialPrefetching: true`.

## Test Command & Base URL

- **Focused `instant()` E2E suite:**
  ```bash
  PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000 pnpm playwright test e2e/06-public-auth-instant.spec.ts
  ```
- Uses `import { instant } from "@next/playwright"` (`16.3.8`, aligned with `next@16.3.8`).
- `playwright.config.ts` reads `PLAYWRIGHT_TEST_BASE_URL` (default `http://localhost:3000`).

## Test Context

- **Routes covered:** Public routes (`/`, `/houses`, `/houses/[houseSlug]`, `/faq`, `/coverage`, `/partners/apply`, `/privacy`, `/terms`, `/security`, `/consent`, `/track`), customer/auth flows (`/login`, `/register`, `/forgot-password`, `/cart`, `/checkout`), and partner workspace routes (`/partner/[houseSlug]/*` via `e2e/08-partner-instant.spec.ts`).
- **Authentication:** `public; no authentication` for `06-*` and `07-*`; `08-partner-instant.spec.ts` uses optional `E2E_PARTNER_EMAIL`, `E2E_PARTNER_PASSWORD`, and `E2E_PARTNER_SLUG` (skips cleanly when unset).
- **Locale:** Cookie-based `NEXT_LOCALE` (`fr` default, `en`, `sw` supported; no `/[locale]` URL prefix).
- **Viewports verified (D2):** Desktop `1280x800` and Mobile `390x844`.

## Drift

- **Root i18n cookie boundary:** SafiHub keeps cookie-based `NEXT_LOCALE` i18n without a `/[locale]` segment (`src/i18n/request.ts` reads `cookies()` unless an explicit `locale` is passed), inside `RootLayout`'s `<Suspense fallback={<RootShellFallback />}>` wrapping `<RootProviders>`. Under `@next/playwright` `instant()` with `EXPOSE_TESTING_API=1` active at server runtime, initial hard loads (`page.goto`) commit `<RootShellFallback />` (`[role="status"]`) immediately while the lock holds `cookies()`, then stream hero/form UI upon lock release; soft navigations (`<Link>` clicks) keep `RootProviders` mounted and commit each destination's prefetched App Shell directly inside `instant()`.
- **Next.js 16 `<Activity>` offscreen DOM:** Soft navigations preserve the previous route's DOM with `display: none` inside `<Activity>`, so Playwright assertions must filter for visible elements (`.filter({ visible: true }).first()`).
- **Per-link prefetching:** List cards on `/houses` use default shared App Shell prefetch (`SessionNavbar` + `HouseDetailSkeleton`) to save 3G bandwidth across 57+ houses, while `MapHousePreview` uses `prefetch={true}` after explicit map-pin selection.
- **Database dependency:** `/houses` and `/houses/[houseSlug]` card navigation checks depend on at least one active approved house in the configured `DATABASE_URL` (tests guard gracefully if empty).

## Iteration Loop

1. Run `EXPOSE_TESTING_API=1 pnpm build` (stop any running server on `:3000` first if rebuilding).
2. Start `pnpm start --port 3000` as a background daemon and wait for HTTP 200 on `http://localhost:3000`.
3. Run `PLAYWRIGHT_TEST_BASE_URL=http://localhost:3000 pnpm playwright test e2e/06-public-auth-instant.spec.ts`.
4. Stop the background server when finished.
