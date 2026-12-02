# Testing & Troubleshooting Guide

This document covers SafiHub's testing infrastructure, execution commands, acceptance criteria test scenarios, quality gates, and 16 known architectural traps and gotchas.

---

## 1. Testing Infrastructure & Quality Gates

SafiHub uses **Vitest** for unit and integration testing, centralized under `src/test/`:

- **Unit Tests (`src/test/unit/`):** Fast, isolated tests mocking external calls (e.g. `order-validation.unit.test.ts`, `opening-hours.unit.test.ts`, `cash-ceiling.unit.test.ts`, `delivery-fees.unit.test.ts`).
- **Integration Tests (`src/test/integration/`):** Database-backed and multi-service flows (`*.integration.test.ts`).

### Vitest Runner Commands

Run tests using Vitest:

```bash
# Run all tests once
pnpm vitest run

# Run tests in interactive watch mode
pnpm vitest

# Run targeted test file
pnpm vitest run src/test/unit/order-validation.unit.test.ts

# Run with coverage report
pnpm vitest run --coverage
```

### Server-Only Resolution in Vitest
Modules that import `server-only` (such as `order.service.ts` or `auth.ts`) require React server conditions. Configure Vitest (`vitest.config.ts`) with `resolve.conditions: ['react-server']` or provide `NODE_OPTIONS='--conditions=react-server'`:

```bash
NODE_OPTIONS='--conditions=react-server' pnpm vitest run
```

### Pre-Commit Quality Gates
Before considering any task or PR complete, run:
1. **Typecheck:** `pnpm tsc --noEmit`
2. **Lint:** `pnpm lint`
3. **Tests (Vitest):** `pnpm vitest run` (or targeted test suite for touched code)

---

## 2. Acceptance Criteria Verification Scenarios

Each acceptance criterion from the product specification is mapped to an automated or manual verification test:

### Checkout & Validation
1. **Outside Opening Hours:** Given a slot outside the house's operating hours, when the customer submits checkout, the server refuses it and returns the next available open slot.
2. **Price Changed Mid-Cart:** Given an item price changed after it was added to the cart, when the customer submits checkout, the server rejects with `PRICE_CHANGED` and prompts for confirmation with updated prices.
3. **Double Submission:** Given the same checkout submitted twice with identical `idempotencyKey`, exactly one order record is created in `orders`.
4. **Below Minimum Order:** Given a cart item total below `house.minOrderAmount`, checkout is refused and the missing amount is displayed.
5. **Capacity Exceeded:** Given a house's daily order capacity is reached, that slot is omitted from available selections.

### Acceptance & Expiry
6. **Opening-Hours Timer Expiry:** Given an order waiting for acceptance, the house is reminded at 50% of the delay, the admin is alerted at 75%, and the order transitions to `expired` at 100% of open-hours time, preserving the cart.
7. **On-Behalf Actions:** Given an unreachable house, when the admin accepts on its behalf, `order_events` records `onBehalfOf: houseId`.

### Pickup & Reception
8. **Count Discrepancy Gate:** Given a courier pickup count differing from declared items, a price adjustment is generated and the order cannot transition to `washing` until the customer approves.
9. **Mandatory Condition Photos:** Given an item flagged valuable or damaged, the courier cannot complete the pickup mission without attaching at least one condition photo.
10. **Excluded Items Return:** Given an item the house does not treat, it is marked `returned`, removed from the order total with zero cleaning fee, and scheduled for return delivery.
11. **Auto-Conforming Reception:** Given 1 hour of opening-hours time after reception with no reported discrepancy, Inngest automatically transitions the order to conforming (`washing`).

### Delivery & Cash
12. **Cash Ledger Update & Receipt:** Given a completed delivery, when the courier inputs cash collected, `cash_ledger` records the entry and the customer receives an automated payment confirmation message.
13. **Cash Ceiling Lockout:** Given a courier whose held cash balance exceeds `cashCeiling`, the server blocks them from starting or accepting any new delivery missions until daily cash is remitted to the admin.

### Privacy & Coverage
14. **House Privacy Firewall:** Given a house staff account, when order details are retrieved, the returned JSON contains no customer phone number, last name, or street landmark.
15. **Unserved Neighborhood:** Given a neighborhood marked `not_served`, no houses are listed and the user can submit a `coverage_requests` record.
16. **Courier Dual-Zone Check:** Given a mission to dispatch, only couriers covering both the customer's zone and the house's zone are offered.

---

## 3. Common Gotchas & Architectural Traps

### 1. Opening-Hours Timer Arithmetic
- **Trap:** Calculating `acceptanceDeadline` using simple addition (`Date.now() + 45 * 60 * 1000`).
- **Fix:** If the order is created near closing time, calculate remaining minutes today and roll the balance over to the house's opening time the next active business day.

### 2. Client-Supplied Totals Are Untrusted
- **Trap:** Storing `itemsTotal` or `deliveryFee` directly from client cart payloads.
- **Fix:** Always recalculate item sums from `house_items` and delivery fees from `zone_fees` on the server inside `validateOrderPlacement()`.

### 3. House Data Leaks (Privacy Firewall)
- **Trap:** Using `db.query.orders.findFirst({ with: { customer: true } })` directly in house-facing routes.
- **Fix:** House queries must use a restricted Drizzle projection omitting `customer.phone`, `customer.name` (projecting first name only), and `orders.landmark`.

### 4. Courier Cash Ceiling Gate
- **Trap:** Allowing dispatch or mission starts without checking courier unremitted cash.
- **Fix:** Verify `getUnremittedCash(courierId) < cashCeiling` before allowing a courier to start a `delivery` mission.

### 5. Missing Checkout Idempotency Keys
- **Trap:** Creating orders without checking `(customer_id, idempotency_key)`.
- **Fix:** Unstable mobile networks in Bukavu cause double taps. Always enforce unique idempotency keys on order creation.

### 6. Floating-Point Currency Math
- **Trap:** Using `0.15 * total` with JavaScript `Number` floats for commissions and prices.
- **Fix:** Store all money as integers in minor units / CDF. Round integer divisions explicitly using `Math.round()` or integer arithmetic.

### 7. Uncompressed Photo Uploads
- **Trap:** Uploading 8MB smartphone photos over mobile 3G.
- **Fix:** Always compress photos in-browser (< 1280px, WebP < 300KB) before requesting presigned URLs and uploading.

### 8. Server File Proxying
- **Trap:** Streaming files through Next.js server actions or API routes.
- **Fix:** Direct uploads to Cloudflare R2 via presigned PUT URLs; direct downloads via presigned GET URLs.

### 9. Synchronous External Calls in Request Paths
- **Trap:** Awaiting SMS dispatch or background expiry timers in checkout Server Actions.
- **Fix:** Emit typed Inngest events and return immediately to the customer.

### 10. `server-only` in Vitest & Unit Tests
- **Trap:** Running `pnpm vitest run src/test/unit/...` on modules importing `server-only` and receiving `Error: This module cannot be imported from a Client Component`.
- **Fix:** Configure Vitest with `resolve.conditions: ['react-server']` in `vitest.config.ts`, or pass `NODE_OPTIONS='--conditions=react-server'` when executing tests importing server modules.

### 11. Hand-Editing Applied Migrations
- **Trap:** Modifying an existing SQL file in `drizzle/` that has already run against the database.
- **Fix:** Always edit schema TypeScript files and generate new migrations with `pnpm drizzle-kit generate`.

### 12. Async Next.js 16 Route Params
- **Trap:** Accessing `params.orderId` directly without `await`.
- **Fix:** In Next.js 16, route parameters are promises: `const { orderId } = await params`.

### 13. Premature Washing Transition
- **Trap:** Transitioning an order from `price_adjusted` to `washing` before receiving customer confirmation.
- **Fix:** Washing must remain blocked until the customer approves via app, on-the-spot courier confirmation, or admin phone confirmation.

### 14. Confusing Non-Accepted Items with Price Adjustments
- **Trap:** Charging or discounting excluded garments that a house cannot treat.
- **Fix:** Excluded garments are marked `status: 'returned'`, subtracted from the total, and returned to the customer with zero fee.

### 15. Courier Dual-Zone Compatibility
- **Trap:** Assigning a mission to a courier who only covers the house's zone but not the customer's zone.
- **Fix:** Couriers must be verified against `courier_zones` for **both** the customer zone and house zone.

### 16. Local-Only Assets in Git
- **Trap:** Committing `.agents/` or `skills-lock.json` to version control.
- **Fix:** Verify these paths are kept strictly in `.gitignore`.

### 17. Better Auth Signed Cookies in Tests
- **Trap:** Manually inserting rows into `schema.session` and setting `cookie: better-auth.session_token=<token>` causes `auth.api.getSession()` to return null because Better Auth signs cookie tokens using `BETTER_AUTH_SECRET`.
- **Fix:** In integration tests, call `auth.api.signInEmail({ body: { email, password }, asResponse: true })` and pass the returned `Set-Cookie` header into subsequent request headers.

### 18. Sentry Next.js Config Import in v11+
- **Trap:** Importing `withSentryConfig` from `@sentry/nextjs` causes type errors or build failures in `@sentry/nextjs` v11+.
- **Fix:** Import `withSentryConfig` from `@sentry/nextjs/config`.

### 19. Sentry Customer Privacy Firewall & Distributed Tracing Scrubbing
- **Trap:** Emitting Sentry errors or distributed tracing spans that accidentally include customer or courier phone numbers in user profiles, tags, extra context, breadcrumbs, or span data.
- **Fix:** Register `scrubPhoneNumbers()` in both `beforeSend` and `beforeSendSpan` across all four Sentry configurations (`sentry.client.config.ts`, `sentry.server.config.ts`, `sentry.edge.config.ts`, `src/services/error/sentry-error-handler.ts`). This scrubs `phone`, `phoneNumber`, `contactPhone`, and `mobile` from users, tags, extra, span attributes, breadcrumbs, request bodies, query strings, and exception values while preserving diagnostic context.

### 20. Production Auth Secret Requirement
- **Trap:** Running in production without `BETTER_AUTH_SECRET` allows session forgery risks.
- **Fix:** SafiHub requires `BETTER_AUTH_SECRET` in production and immediately halts initialization if unset. Always configure `BETTER_AUTH_SECRET` in production environment variables.

### 21. React Server Conditions vs. Client Navigation in Vitest
- **Trap:** Running `NODE_OPTIONS='--conditions=react-server'` on test files that import `next/navigation` fails with `_react.default.createContext is not a function` because the React Server build intentionally omits client context APIs.
- **Fix:** Only pass `--conditions=react-server` when testing pure Server Components or isolated modules that import `server-only`. For tests importing navigation or client-compatible hooks, run Vitest normally without `--conditions=react-server`.

### 22. Empty Form Submissions & Client-Side Validation (`react-hook-form` + Zod)
- **Trap:** Forms using `<form action={formAction} noValidate>` with uncontrolled inputs bypass HTML5 validation without client-side checks. Submitting empty fields dispatches premature server action requests over mobile networks and can surface Next.js dev overlay crashes (`segment-explorer-node.js` module factory unavailable in `ErroredHtml`), resulting in forms that appear to submit with no visible error feedback.
- **Fix:** Use `react-hook-form` with `@hookform/resolvers/zod` and centralized Zod schemas (`src/lib/validations/`). Empty or invalid inputs are caught client-side before any network dispatch, displaying immediate localized inline errors (`next-intl`).

### 23. Admin Dispatch Zone Compatibility & AC 20
- **Trap:** Assigning a pickup or delivery mission in `/admin/dispatch` to a courier whose covered zones do not include both the customer's neighborhood zone and the laundry house's neighborhood zone.
- **Fix:** Both the dispatch service (`assignMissionToCourier`) and query (`getEligibleCouriersForZones`) enforce dual-zone coverage per AC 20. Only couriers covering both zones are presented in the dispatch assignment dropdown; attempting to force-assign an ineligible courier triggers an immediate rejection Result.

### 24. Neon HTTP Driver vs. Multi-Query Transactions
- **Trap:** The default `@neondatabase/serverless` HTTP connection (`neon()`) does not support interactive transactions (`db.transaction()`), causing multi-statement writes to execute non-atomically or fail.
- **Fix:** SafiHub instantiates Drizzle using `Pool` from `@neondatabase/serverless` and `drizzle-orm/neon-serverless`, which supports full interactive transactions across multi-statement flows (e.g. `insertOrderWithDetails`, staff account creation with credentials and house member records).

### 25. Courier Offline Queue Synchronization & Empty Fallback String Trap
- **Trap:** Falling back to a non-empty default message (e.g. `(action.payload.reason as string) || "Pickup failed"`) during offline queue synchronization silently masks empty string payloads, preventing server validation from rejecting invalid actions (violating AC 14).
- **Fix:** Use nullish coalescing `?? ""` (`(action.payload.reason as string) ?? ""`) so that missing or empty reason strings correctly propagate to domain validation, returning clear rejection errors for conflict resolution.

### 26. Orders Guest Tracking Token Column Name
- **Trap:** Querying `schema.orders.guestToken` in DAL or service layers.
- **Fix:** The order schema column for the public guest tracking URL token is named `trackingToken` (`schema.orders.trackingToken`), indexed via `orders_tracking_token_unique`.

### 27. Blocked Phone Check Excludes Merged Guest User Accounts
- **Trap:** `isPhoneOrEmailBlocked` checking `banned: true` without filtering out `status: 'merged'`, which inadvertently treats legitimate customers who converted from phone-order guest accounts as blocked abusive users.
- **Fix:** Explicitly include `ne(schema.user.status, "merged")` in the query filter so only genuinely blocked/banned accounts (`status: "blocked"` or administrative bans) prevent checkout and registration.


### 28. Rate Limiting Must Use Shared Storage (Upstash)
- **Trap:** A process-local `Map` rate limiter resets on every cold start and is per-instance on Vercel, so login/register/checkout limits are trivially bypassed.
- **Fix:** `src/services/abuse/rate-limiter.ts` uses `@upstash/ratelimit` (sliding window) backed by `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`. The in-memory store is used only when `NODE_ENV === "test"`. If Upstash is unconfigured or erroring, it fails open and logs an error, so set the env vars in every deployed environment. All `rateLimit*` helpers are async and must be awaited.

### 29. Retry Fee Is Charged Once, Inside the Failed-Pickup Transaction
- **Trap:** Calling `applyRetryFeeToOrder` (non-transactional, uses the global `db`) from inside `failPickupMissionAtomic`, or charging on every failure past the threshold.
- **Fix:** The DAL transaction increments `deliveryFee`/`totalDue` and writes a `note` audit event only when the customer failed-pickup count equals `RETRY_FEE_FAILED_PICKUP_COUNT` (2, from `src/lib/fees.ts`).

### 30. Direct User Insertions Omit Better Auth Credential Accounts
- **Trap:** Inserting rows into `schema.user` directly (e.g. during partner application approval) creates a user profile without an associated `schema.account` record with `providerId: 'credential'`. As a result, the user has no password and cannot sign in via email/password, leaving the account stranded or reliant on external email deliverability.
- **Fix:** In `approveHouseApplicationTransaction`, atomically insert or update the credential record in `schema.account` using `hashedPassword` (`better-auth/crypto`) in the same database transaction. Return the generated temporary password once to the administrator to transmit directly to the partner via WhatsApp or SMS.

### 31. Synchronous setState in useEffect (React 19 / ESLint)
- **Trap:** Synchronously calling `setSlots([])` or `setIsLoading(true)` in the body of a `useEffect` triggers cascading render warnings and fails `pnpm lint` with `react-hooks/set-state-in-effect`.
- **Fix:** Derive loading and fallback states during render (`const isLoading = hasParams && !matchesCurrentParams`). Only invoke `setState` inside asynchronous resolution handlers (`.then()`, `.catch()`).

### 32. Mocking Neighborhood Status in Domain Tests
- **Trap:** Setting `status: "active"` when mocking `NeighborhoodData` fails TypeScript compilation because `NeighborhoodStatus` is strictly `"served" | "paused" | "not_served"`.
- **Fix:** Use `"served"` for active operational neighborhoods in mock test contexts.

### 33. PostGIS Extension Filter & Coordinate Order (`xy` = `[lng, lat]`)
- **Trap:** Running `drizzle-kit generate` with PostGIS enabled without `extensionsFilters: ["postgis"]` causes Drizzle Kit to introspect PostGIS system tables (`spatial_ref_sys`). Additionally, passing `(lat, lng)` to `ST_MakePoint` or Drizzle's `geometry(..., { mode: "xy" })` transposes coordinates into the Indian Ocean.
- **Fix:** Keep `extensionsFilters: ["postgis"]` in `drizzle.config.ts`. Always pass `(longitude, latitude)` (`x = lng`, `y = lat`) to `ST_MakePoint(lng, lat)` and read `ST_Y(geom)` for latitude and `ST_X(geom)` for longitude.

### 34. MapLibre GL Dynamic Import & Worker URL Under Next.js 16 Turbopack
- **Trap:** Importing `maplibre-gl` at the top level of a Server Component or calling `next/dynamic(..., { ssr: false })` inside a Server Component breaks prerendering under `cacheComponents: true` and ships ~230 KB of WebGL JS in the initial bundle. Additionally, MapLibre GL v6 resolves its Web Worker via `new URL("./maplibre-gl-worker.mjs", import.meta.url)` (using a dynamic template string), which Turbopack does not emit into `/_next/static/chunks/`, causing `Worker failed to load. Check that the worker URL is correct.` at runtime.
- **Fix:** Isolate `next/dynamic(() => import("./base-map"), { ssr: false })` inside a `"use client"` wrapper (`src/components/map/lazy-map.tsx`), serve `public/maplibre-gl-worker.mjs`, and call the named export `setWorkerUrl("/maplibre-gl-worker.mjs")` from `"maplibre-gl"` in `src/components/map/base-map.tsx` (MapLibre GL v6 ESM has named exports only, no default export).

### 35. `next/dynamic` with `{ ssr: false }` in Server Components
- **Trap:** Invoking `dynamic(() => import(...), { ssr: false })` directly in a Server Component (e.g. `layout.tsx` or `page.tsx`) causes Turbopack build failure: `ssr: false is not allowed with next/dynamic in Server Components`.
- **Fix:** Move client-only shell components (such as `CustomerBottomNav`, `LanguageSwitcher`, and `Toaster`) into a dedicated Client Component leaf (`"use client"`, e.g. `src/components/common/client-shell-addons.tsx`). Server layouts then render this single container leaf without issues.

### 36. Unconditional Modal Mounting Bloats Chunk Size & Hydration
- **Trap:** Statically importing dialogs and rendering `<MyModal isOpen={false} />` forces the bundler to include all dialog subcomponents, form validation libraries, and mutation actions in the initial route bundle. Even when visually hidden, the React virtual DOM must instantiate and reconcile the trees.
- **Fix:** Dynamically import overlays using `next/dynamic` (`{ ssr: false }`) and conditionally render them only when open: `{isOpen && <MyModal isOpen={isOpen} onClose={...} />}`.

### 37. Monolithic Translation Dictionaries Degrade Mobile 3G Parse Time
- **Trap:** Providing the full `messages` dictionary containing `admin` (~63KB) and `house` (~47KB) portal namespaces to public customer routes causes unnecessary JS payload transfer and parsing delays on 3G devices.
- **Fix:** Strip `admin` and `house` from the root `NextIntlClientProvider` in `src/app/layout.tsx`. Inject them via nested providers in `src/app/admin/layout.tsx` and `src/app/partner/layout.tsx`.

### 38. Passkey Registration Succeeds on Device Then Fails Verification (`INVALID_ORIGIN` / `rpID` Mismatch)
- **Trap:** `GET /api/auth/passkey/generate-register-options` skips Better Auth's `originCheckMiddleware`, and WebAuthn allows the browser to create a passkey whenever `rpID` is a suffix of the page host (e.g. `safihub.cd` on `www.safihub.cd`, or `localhost` on `localhost:3002`). The user creates the passkey in their OS/browser prompt, then `POST /api/auth/passkey/verify-registration` fails with `403 INVALID_ORIGIN` or `FAILED_TO_VERIFY_REGISTRATION` if `trustedOrigins` / `passkey.origin` only contain a single exact URL (missing `www.`/apex siblings, Vercel preview URLs via `VERCEL_ENV=preview` / `VERCEL_BRANCH_URL` / `VERCEL_URL`, or alternate dev localhost ports), or if `rpID` retains a leading `www.`. Passing wildcard origins like `http://localhost:*` directly to `passkey({ origin })` also fails because `@simplewebauthn/server` checks `expectedOrigin.includes(origin)` by exact string equality.
- **Fix:** Centralize origin and RP ID resolution in `src/services/auth/auth-origins.ts` (`resolveAuthBaseOrigin`, `resolvePasskeyRpId`, `resolveTrustedOrigins`, `resolvePasskeyOrigins`). Strip `www.` from `rpID`, include `www.`/apex siblings and Vercel deployment origins in `trustedOrigins` and production `passkey.origin`, allow `http://localhost:*` / `http://127.0.0.1:*` in `trustedOrigins` outside production, and omit `passkey.origin` outside production so `@better-auth/passkey` verifies against the request `Origin` header already checked by `originCheckMiddleware`.

### 39. `@ui-sdk/react` `Select` Dropdown Stops Opening After Soft Route Navigation (`<Activity>`)
- **Trap:** Under Next.js 16.3 `cacheComponents: true`, client-side route navigation hides visited routes with React 19 `<Activity mode="hidden">` instead of unmounting them. Effect/ref cleanups call `hidePopover()` on `SelectContent`, and when returning to the route (`<Activity mode="visible">`), `@ui-sdk/core`'s internal popup state is out of sync with the browser's Popover API top layer: clicking `SelectTrigger` sets `aria-expanded="true"` and `data-open=""` on `SelectContent`, but never calls `showPopover()`, leaving `[popover]:not(:popover-open)` at `display: none`.
- **Fix:** Track `<Activity>` hide/restore cycles in the `Select` wrapper (`src/components/ui/select.tsx`) via a `useLayoutEffect` cleanup + `activityEpoch` state key so `<UiSelect>` cleanly remounts when restored from `<Activity>`, while preserving `preservedDefaultValue` for uncontrolled selects.



