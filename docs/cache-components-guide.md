# Cache Components & Instant Navigation Guide

> **Scope:** Reference architecture synthesis (`aurorascharff/next-intl-cache-components`, `dialoghmari/nextjs-cache-component`, and Vercel Academy *Cache Components for Instant and Fresh Pages*), paired with the `next-cache-components-adoption` and `next-cache-components-optimizer` workflows, plus a concrete public-route audit and optimization roadmap for SafiHub.
>
> **Verified Environment:** `next@16.3.8` (Turbopack), `next-intl@4.14.9`, `react@19.2.8`.

---

## 1. Reference Architecture Synthesis (Next.js 16.3.8 + `next-intl` 4.14.9)

### 1.1 `aurorascharff/next-intl-cache-components` — Solving `next-intl` + `cacheComponents` via `next/root-params`

- **Core Problem:** Calling `cookies()` or `headers()` inside `src/i18n/request.ts` turns every `getLocale()`, `getMessages()`, and `getTranslations()` call into a request-time read. With `cacheComponents: true`, that either breaks prerendering, forces manual `locale` prop-drilling into every `"use cache"` function, or pushes the entire page tree into a root `<Suspense>` fallback (leaving an empty static shell).
- **Reference Solution:**
  1. Place the root layout inside a `[locale]` root dynamic segment (`src/app/[locale]/layout.tsx`) and export `generateStaticParams()` returning all supported locales (`fr`, `en`, `sw`).
  2. Route requests through `src/proxy.ts` using `createMiddleware(routing)` from `next-intl/middleware`.
  3. In `src/i18n/request.ts`, resolve the active locale via `next/root-params` instead of `cookies()` / `headers()`:
     ```ts
     import * as rootParams from "next/root-params";
     import { hasLocale } from "next-intl";
     import { getRequestConfig } from "next-intl/server";
     import { routing } from "./routing";
     import { notFound } from "next/navigation";

     export default getRequestConfig(async ({ locale }) => {
       if (!locale) {
         const paramValue = await rootParams.locale();
         if (hasLocale(routing.locales, paramValue)) {
           locale = paramValue;
         } else {
           notFound();
         }
       }
       return {
         locale,
         messages: (await import(`../../messages/${locale}.json`)).default,
       };
     });
     ```
- **Verified Version Facts in SafiHub (`next@16.3.8` + `next-intl@4.14.9`):**
  - `next/root-params` is built into `next@16.3.8` without requiring `experimental.rootParams` in `next.config.ts` (confirmed in `node_modules/next/dist/server/config-shared.d.ts` and `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/next-root-params.md`).
  - `next-intl@4.14.9` marks `RequestLocaleCache` / `setRequestLocale` as `@deprecated Please migrate to next/root-params` (confirmed in `node_modules/next-intl/dist/types/server/react-server/getRequestConfig.d.ts`).
  - Calling `await rootParams.locale()` (directly or indirectly through `getTranslations()`) inside `"use cache"` automatically makes `locale` part of the cache key—no `locale` prop-drilling needed.
  - With `cacheComponents: true`, every root param segment (`[locale]`) **must** export `generateStaticParams()` returning at least one value or the build fails.
  - Note: `next/root-params` cannot be called in Client Components, Server Actions, or Route Handlers.
- **Clean-URL Compatibility Options for SafiHub:**
  - **Option A — `localePrefix: "never"` (with `localeCookie: { name: "NEXT_LOCALE" }`):** Preserves 100% clean public URLs (`/`, `/houses`, `/faq`, `/track/[token]`) while `src/proxy.ts` internally rewrites to `/[locale]/...` so each locale prerenders a real static shell.
  - **Option B — `localePrefix: "as-needed"`:** Keeps `/` clean for the default French locale (`fr`) and exposes `/en/...` and `/sw/...` for real multilingual `hreflang` SEO and shareable localized URLs.

### 1.2 `dialoghmari/nextjs-cache-component` — Composable Caching Granularities

Demonstrates the four core composition patterns unlocked by `cacheComponents: true` (replacing legacy route segment configs `dynamic`, `revalidate`, and `fetchCache`):

| Pattern | Mechanism | Use Case |
| :--- | :--- | :--- |
| **Static Page + Cached Components** | Static page shell with independent `"use cache"` child components | Marketing pages, catalogs, landing pages with independently expiring blocks |
| **Dynamic Route + Cached Islands** | Route stays dynamic by default; stable subtrees use `"use cache"` while live reads stay uncached inside `<Suspense>` | Personalized pages / dashboards / detail pages with shared catalog data |
| **Cached Page + Dynamic Islands** | `"use cache"` on the page component with isolated uncached `<Suspense>` children | Mostly static reports/guides with a small live status indicator |
| **Mixed TTL Profiles** | Multiple components on one page using distinct named `cacheLife()` profiles | Pages combining near-real-time availability with hourly/daily reference data |

- **Legacy Config Replacement:**
  - `export const dynamic = "force-dynamic"` → Remove (routes are dynamic by default).
  - `export const dynamic = "force-static"` → `"use cache"` + `cacheLife("max")`.
  - `export const revalidate = N` → `"use cache"` + `cacheLife(...)`.
  - `export const fetchCache = "force-cache"` → `"use cache"`.

### 1.3 Vercel Academy (`cache-components`) — Production Caching & Invalidation Playbook

1. **Pair `cacheComponents: true` with `partialPrefetching: true`:**
   - Top-level `NextConfig` option in `next@16.3.8` (`node_modules/next/dist/server/config-shared.d.ts`).
   - `<Link>` prefetches one shared **App Shell** per route (static UI + cached non-URL content with `stale >= 300s`) instead of issuing duplicate full prefetches for every `<Link>` on a page.
   - `<Link prefetch={true}>` opts a specific link into **per-link prefetching** for cached URL-specific content (`params` / `searchParams`).
2. **Cache Variants:**
   - `"use cache"` — Shared across all users. Read `cookies()`, `headers()`, or `searchParams` outside and pass only serializable primitives/plain objects as arguments.
   - `"use cache: private"` — Deduplicated per server request and held in browser router memory for the `stale` duration; never stored in a shared server cache and **excluded from the static shell**. Prefer passing explicit user/tenant IDs into standard `"use cache"` whenever possible.
   - `"use cache: remote"` — Distributed cache across serverless instances for durable shared shells.
3. **Explicit `cacheLife()` Rules (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cacheLife.md`):**
   - Define custom semantic profiles in `next.config.ts` (`cacheLife: { ... }`) using `{ stale, revalidate, expire }`.
   - Note that `stale` is client router cache duration (Next.js enforces a 30s minimum for prefetched links, and **App Shell inclusion under `partialPrefetching` requires `stale >= 300` seconds** — i.e., `minutes`, `hours`, `days`, `weeks`, `max`, or `default`, **not** `seconds`).
   - Call `cacheLife(...)` **directly inside** the `"use cache"` function/component rather than abstracting it into helper utilities, so lifetimes remain explicit and predictable.
   - **Nested Caching:** Inner cached functions can shorten an outer cache's lifetime, never extend it. An outer `"use cache"` without an explicit `cacheLife()` uses `default`.
4. **Invalidation Semantics (`updateTag` vs `revalidateTag`):**
   - `updateTag(tag)` (**Server Actions only**): Immediately expires tagged entries for **read-your-own-writes** so the acting user sees their mutation on the very next render.
   - `revalidateTag(tag, "max")` (**Server Actions & Route Handlers**): Marks tagged entries stale and refreshes in the background (`stale-while-revalidate`). Ideal for catalogs, webhooks, Inngest background jobs, and cross-user feeds.
   - Avoid the deprecated single-argument `revalidateTag(tag)` form, and reserve `{ expire: 0 }` for rare server-only cases rather than using it as a generic substitute for `updateTag()`.
5. **`connection()` Decision Tree:**
   - Only use `await connection()` when an entire route or an isolated dynamic leaf genuinely requires request-time execution (CSP nonces, `Date.now()`/`crypto.randomUUID()`, 100% user-specific views).
   - **Never** treat `connection()` as a quick fix on routes/components that contain cacheable content.
6. **Serialization, Async & Tag Limits:**
   - All arguments and return values of `"use cache"` functions must be React-serializable (primitives, plain objects, arrays, `Date`, `Map`, `Set`, JSX—no functions/callbacks or symbols).
   - `"use cache"` functions must be `async` and cannot be placed inside `.map()` callbacks (extract a named helper and `Promise.all(...)`).
   - `cacheTag()` enforces max **256 characters** per tag and max **128 tags** per call.

---

## 2. Operational Workflow: Pairing Adoption & Optimizer Skills

SafiHub already has `cacheComponents: true` enabled in `next.config.ts`. Combining `.agents/skills/next-cache-components-adoption` and `.agents/skills/next-cache-components-optimizer` defines the exact engineering loop:

### 2.1 Adoption (`next-cache-components-adoption`)
- **Current SafiHub Status:**
  - `cacheComponents: true` is enabled in `next.config.ts`.
  - **0 public routes** carry `export const instant = false`.
  - **2 authenticated portal files** still carry `export const instant = false`:
    - `src/app/admin/layout.tsx`
    - `src/app/house/page.tsx`
- **Adoption Loop:**
  1. Walk top-down (layouts before descendant pages; removing a leaf opt-out while an ancestor holds `instant = false` hides validation).
  2. Work against `next dev` + browser to inspect what renders in the static shell vs streams in, and verify with `next build --debug-build-paths="..." --debug-prerender`.
  3. **Beware the `◐` false confidence trap:** A `◐ (Partial Prerender)` build glyph only means *some* shell prerendered—if a coarse `<Suspense>` sits too high (such as at the root layout), the shell is just a skeleton frame while all meaningful content streams.

### 2.2 Optimization (`next-cache-components-optimizer`)
- **Objective:** Maximize meaningful UI in the static shell (LCP heading/media, layout chrome, public cached data) and push `<Suspense>` down to the exact request-time leaf. Hoist any UI shared between a fallback and the resolved tree above `<Suspense>`.
- **Automated Verification Loop (Phases P → G):**
  1. **P (Prereqs):** Confirm `next@16.3+` + `cacheComponents: true`, and install `@next/playwright` matching the `next` release line (`16.3.8`).
  2. **0 (Setup):** Document build, test user fixtures, and navigation contracts in `instant-nav.rig.md`.
  3. **A (Rig):** Gate `experimental.exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1"` in `next.config.ts` (never `true` in production), and measure against a production build (`next build && next start`), **never** `next dev` (which does not prefetch and has unreliable locking).
  4. **B & C (Baseline + Locked `instant()` RED):** Assert `SHELL_MARKER` renders unlocked (B), then wrap navigation in `@next/playwright` `instant()` for both initial load (`page.goto`) and soft nav (`<Link>` click) to prove RED under the lock before fixing.
  5. **D (Fix):** Push `<Suspense>` boundaries down, reusing existing `loading.tsx` / `*Skeleton` components (D1) and verifying desktop (`1280×800`) + mobile (`390×844` / `360px`) shell parity (D2).
  6. **E & F (Parity + Differential):** Confirm identical render output, redirects/404s, and preserved client state; prove reverting the fix restores RED and re-applying restores GREEN; ship the locked `instant()` test in CI.
- **Follow-up (`partialPrefetching`):** SafiHub currently has **0** explicit `prefetch=` props across `src/`, making adoption of `partialPrefetching: true` clean and low-risk once public route shells are unlocked.

---

## 3. Current-State Audit of SafiHub Public Routes

### Finding 1 (Critical) — Coarse Root `<Suspense>` Shadows Every Route's Static Shell
- **Locations:**
  - `src/app/layout.tsx` (lines 113–149, specifically `<Suspense fallback={<RootShellFallback />}><RootProviders>{children}</RootProviders></Suspense>` at lines 144–146)
  - `src/components/layout/root-providers.tsx` (line 20: `await Promise.all([getLocale(), getMessages()])`)
  - `src/i18n/request.ts` (line 6: `await cookies()`)
- **Impact:**
  - On initial load (`page.goto`), Next.js prerenders **only `<RootShellFallback />`** (two shimmer bars in `src/components/layout/root-shell-fallback.tsx`) for every single route—including `/`, `/houses`, `/houses/[houseSlug]`, `/faq`, `/coverage`, `/partners/apply`, and `/(legal)/*`.
  - `<html lang={DEFAULT_LOCALE}>` (`src/app/layout.tsx:120`) is hardcoded to `"fr"` even when the user's `NEXT_LOCALE` cookie is `"en"` or `"sw"`.
  - Every inner `<Suspense>` boundary on public pages is completely masked on initial load because the root boundary sits above `{children}`.

### Finding 2 (Critical) — Top-Level `await getTranslations()` in Public Pages & Layouts
- **Locations:**
  - `src/app/houses/page.tsx:46` (`getTranslations("nav")`)
  - `src/app/coverage/page.tsx:44` (`getTranslations("nav")`) + `src/components/coverage/coverage-info-card.tsx:5`
  - `src/app/partners/apply/page.tsx:36-39` (`getTranslations("partnerApply")`, `getTranslations("nav")`) + `src/components/partner/partner-benefits.tsx:5` + `src/app/partners/apply/layout.tsx` (`ScopedIntlProvider` calling `getLocale()`/`getMessages()`)
  - `src/app/track/page.tsx:28` (`getTranslations("track")`)
  - `src/app/(auth)/layout.tsx:10` (`getTranslations("auth")`)
  - `generateMetadata()` across public routes (`/`, `/houses`, `/houses/[houseSlug]`, `/faq`, `/coverage`, `/partners/apply`, `/track`, `/(legal)/*`, `/(auth)/*`)
- **Impact:** Currently masked by Finding 1's root `<Suspense>`, but removing the root `<Suspense>` without migrating `next-intl` to `[locale]` + `next/root-params` would immediately fail prerendering and block soft navigations.

### Finding 3 (High) — `/houses/[houseSlug]` Couples Public Cached Data with Live Session DB Queries & Lacks `generateStaticParams()`
- **Locations:** `src/app/houses/[houseSlug]/page.tsx` (lines 103–180), `src/services/auth/guards.ts` (lines 60–66)
- **Impact:**
  - No `generateStaticParams()` is exported for active approved houses.
  - Inside `HouseDetailContent`, `getCurrentUser()` (which calls `auth.api.getSession({ headers, query: { disableCookieCache: true } })`, hitting Postgres on every request) runs alongside public cached calls (`getCachedCustomerHouseProfile`, `getCachedHouseReviews`, `getCachedHouseRatingStats`, `getCachedNeighborhoods`, `getCachedZoneFees`, `getCachedExchangeRate`).
  - As a result, the public house hero/cover LCP image, identity header, and service catalogue cannot render in the static/cached shell or even stream until the user session DB check completes.

### Finding 4 (High) — `/houses` Cache-Key Fragmentation & Loading Shell Mismatch
- **Locations:**
  - `src/lib/cached-data.ts` (lines 82–93: `getCachedCustomerHousesData(filter)`)
  - `src/services/house/customer-search.service.ts` (lines 40–65)
  - `src/app/houses/loading.tsx` (lines 1–9)
- **Impact:**
  - `getCachedCustomerHousesData(filter)` keys `"use cache"` on the entire `CustomerHouseSearchFilter` object (including free-text `query`, `lat`, `lng`, `sort`, etc.). Every unique search string or coordinate pair misses the cache and re-runs 4 base DB queries (`getCustomerHousesList`, `getNeighborhoods`, `getZones`, `getZoneFees`).
  - `src/app/houses/loading.tsx` renders `<HousesSearchSkeleton />` without `<SessionNavbar variant="solid" />`, unlike `src/app/houses/[houseSlug]/loading.tsx`.

### Finding 5 (Medium) — Navbar & Home Hero/CTA Shell Gaps
- **Locations:**
  - `src/components/home/header/session-navbar.tsx` (lines 19–85)
  - `src/components/home/session-cta-link.tsx` (lines 7–24)
  - `src/components/home/hero/home-neighborhood-checker.tsx` (lines 5–19)
- **Impact:**
  - `NavbarStaticFallback` renders gray shimmer bars instead of real static public nav links (`Home`, `Houses`, `Become Partner`); only the right-side auth slot (`Connexion / S'inscrire` vs authenticated user actions + notifications) varies per session.
  - Both `AuthenticatedNavbar` and `ResolvedSessionCta` call `await connection()` redundantly before `getCurrentUser()` (which already awaits `headers()`).
  - `SessionCtaLink` renders a disabled `<RoleCtaLink roleKey="guest" disabled />` fallback instead of an interactive default `/houses` link in the static shell.
  - `HomeNeighborhoodChecker` wraps `getCachedNeighborhoods()` (already `"use cache"` with `cacheLife("hours")`) inside `<Suspense fallback={null}>`, needlessly excluding it from the static hero shell and risking layout shift when it mounts.

### Finding 6 (Medium) — Static & Semi-Static Public Routes Trapped Behind Coarse `<Suspense>`
- **`/faq` (`src/app/faq/page.tsx:115-127`):** Wraps the entire FAQ page body (which uses zero DB/session/URL reads) in `<Suspense fallback={<FaqPageSkeleton />}>` solely because of `getTranslations("faq")`.
- **`/(legal)/consent` (`src/app/(legal)/consent/page.tsx:45-51`):** Wraps the entire article in `<Suspense fallback={<LegalPageSkeleton />}>` due to `getTranslations("consentPage")`, whereas `/privacy`, `/terms`, and `/security` use `useTranslations` and would prerender directly once root i18n is static-shell safe.
- **`/partners/apply` (`src/app/partners/apply/page.tsx:70-89`):** Only reads `getCachedNeighborhoods()` (already cached); once `next/root-params` is adopted, the entire page can prerender without a form skeleton fallback.
- **`/coverage` (`src/app/coverage/page.tsx:27-41` & `src/app/coverage/loading.tsx`):** `CoverageFormStream` couples cached `getCachedNeighborhoods()` with `searchParams` and `getCurrentUser()` (only used to prefill `defaultPhone`). Additionally, `src/app/coverage/loading.tsx` uses raw `bg-slate-50/50`, `bg-white`, `border-slate-200/80`, and `h-18` instead of theme-aware semantic tokens (`bg-background`, `bg-card`, `border-border`) and `h-20`.
- **`/track` & `/track/[token]`:** `/track` (`src/app/track/page.tsx`) already uses `<TrackLookupCard recentOrders={[]} />` as a meaningful fallback; `/track/[token]` (`src/app/track/[token]/page.tsx`) is legitimately dynamic (secret token + real-time status) with static navbar/footer shell.
- **`/(auth)/*`:** Already uses `<AuthRedirectGate />` (`<Suspense fallback={null}>` around `redirectIfAuthenticated()`), matching the optimizer's "Deferring an auth gate" pattern; blocked only by root i18n + `AuthLayout`'s `getTranslations("auth")`.

### Finding 7 (Medium) — Caching Config, Revalidation Semantics, Sitemap & SEO
- **`next.config.ts`:** Missing `partialPrefetching: true`, semantic `cacheLife` profiles, and `experimental.exposeTestingApiInProductionBuild`.
- **`src/lib/cached-data.ts` (lines 27–53):** `safeCacheConfig` / `safeCacheTag` wrap `cacheLife()` and `cacheTag()` in helper functions with `try/catch`. Per Next.js 16.3.8 docs, `cacheLife()` and `cacheTag()` should be called directly inside each `"use cache"` function (Vitest mocks for `next/cache` belong in test setup, not runtime wrappers).
- **Missing `updateTag()` (`src/actions/`):** Across 418 `revalidateTag`/`revalidatePath` references in `src/actions/`, `updateTag()` is never used. Partner/user mutations where the actor must see their own write immediately (e.g., `partner-settings.actions.ts`, `partner-review.actions.ts`, `review.actions.ts`, `admin-house.actions.ts`, `admin-catalog.actions.ts`, `admin-coverage.actions.ts`) currently use `revalidateTag(tag, "max")` (SWR).
- **`src/app/sitemap.ts` (line 76):** Calls uncached `getCustomerHousesData({})` instead of `getCachedCustomerHousesData({})`.
- **`src/lib/seo.ts` (lines 84–88):** Because URLs are cookie-based, `alternates.languages` (`fr-CD`, `sw-CD`, `en-US`) currently all emit the same `canonicalUrl`.

---

## 4. Prioritized Improvement Roadmap (Starting with Public Routes)

### Phase 0 — Verification Rig (`next-cache-components-optimizer`)
1. Install `@next/playwright` matching `next@16.3.8`.
2. Add `experimental: { exposeTestingApiInProductionBuild: process.env.EXPOSE_TESTING_API === "1" }` in `next.config.ts`.
3. Create `instant-nav.rig.md` documenting local `next build && next start` rig, test data prerequisites, and viewport checks (`1280×800` desktop + `390×844` / `360px` mobile).
4. Add locked `@next/playwright` `instant()` tests covering both **initial load** (`page.goto`) and **soft navigation** (`<Link>` clicks) for `/`, `/houses`, `/houses/[houseSlug]`, `/faq`, and `/coverage`.

### Phase 1 — Unlock True Static Shells via `next/root-params` + `[locale]` + `src/proxy.ts`
- **Architectural Fork (Decide Before Implementing):**
  - **Option A (`localePrefix: "never"`):** Keeps every existing URL unchanged (`/`, `/houses`, `/faq`, `/track/[token]`) with `NEXT_LOCALE` cookie persistence, while `src/proxy.ts` rewrites internally to `src/app/[locale]/...`. Zero route/SEO URL churn.
  - **Option B (`localePrefix: "as-needed"`):** Keeps `/` for French and exposes `/en/...` and `/sw/...`, unlocking true multilingual `hreflang` SEO and distinct localized OG/canonical URLs.
- **Steps once chosen:**
  1. Add `src/proxy.ts` with `next-intl/middleware` + `defineRouting(...)`.
  2. Move routes under `src/app/[locale]/` with `generateStaticParams()` returning `["fr", "en", "sw"]`.
  3. Update `src/i18n/request.ts` to resolve `locale` via `next/root-params` (`await rootParams.locale()`).
  4. Remove the coarse `<Suspense fallback={<RootShellFallback />}>` wrapper in root layout, set `<html lang={locale}>`, and keep `RootProviders` (using `buildRootClientMessages` + `ScopedIntlProvider` so the >76% translation payload reduction from `docs/performance-pass-audit.md` is preserved).

### Phase 2 — Public Route Shell Optimization (Ordered by Traffic & LCP Impact)
1. **Home (`/`):**
   - Split `SessionNavbar` so logo + public nav links prerender in the static shell and only the right-side auth controls suspend.
   - Make `SessionCtaLink` render an interactive `/houses` link in the static shell and upgrade in place for staff roles (`admin`/`courier`/`house`).
   - Remove redundant `await connection()` calls inside `AuthenticatedNavbar` and `ResolvedSessionCta`.
   - Remove unnecessary `<Suspense fallback={null}>` around `HomeNeighborhoodChecker` (its data is already `"use cache"`).
   - Mark `HomeFaqJsonLdInner` with `"use cache"` + `cacheLife("days")` instead of suspending it.
2. **House Detail (`/houses/[houseSlug]`):**
   - Export `generateStaticParams()` returning active approved house slugs.
   - Split `HouseDetailContent` so public cached data (`getCachedCustomerHouseProfile`, `getCachedHouseReviews`, `getCachedHouseRatingStats`, `getCachedNeighborhoods`, `getCachedZoneFees`, `getCachedExchangeRate`) renders directly into the cached shell (including the LCP cover `<Image priority>` and service menu).
   - Defer user-specific `getCurrentUser()` + `getHouseViewerContext()` (`eligibleOrders`, unapproved-house preview banner, review-eligibility button) into an isolated `<Suspense>` leaf.
3. **Houses Directory (`/houses`):**
   - Introduce `getCachedCustomerHousesBaseData()` (cached once for `houses`, `neighborhoods`, `zones`, `zoneFees`) and run deterministic in-memory filtering outside the cache boundary, calling PostGIS `findHousesWithinRadius()` only when `lat`/`lng`/`radiusKm` are provided.
   - Align `src/app/houses/loading.tsx` with `<SessionNavbar variant="solid" />`.
4. **Static & Utility Public Routes (`/faq`, `/(legal)/*`, `/partners/apply`, `/coverage`, `/track`, `/(auth)/*`):**
   - Remove full-page `<Suspense>` wrappers from `/faq` and `/(legal)/consent` once `getTranslations()` is shell-safe via `next/root-params`.
   - Remove form `<Suspense>` on `/partners/apply` (`getCachedNeighborhoods()` is already cached).
   - On `/coverage`, pass cached `neighborhoods` directly and isolate only `searchParams` + `getCurrentUser()` phone prefill behind `<Suspense>`; update `src/app/coverage/loading.tsx` to use semantic theme tokens (`bg-background`, `border-border`, `bg-card`, `h-20`).
   - Keep `/track/[token]` dynamic with static navbar/footer shell and inner `<Suspense>` boundaries.

### Phase 3 — Config, `cacheLife` Profiles & Revalidation Hygiene
1. Define semantic `cacheLife` profiles in `next.config.ts` ensuring **`stale >= 300`** on every profile included in App Shells (`catalog`, `houses`, `coverage`, `reviews`, `staticContent`).
2. Inline `cacheLife(...)` and `cacheTag(...)` directly inside `"use cache"` functions in `src/lib/cached-data.ts` (mocking `next/cache` in Vitest setup instead of runtime `try/catch` helpers).
3. Switch read-your-own-writes Server Actions (house settings/catalogue/hours/coverage edits, review creation) to `updateTag()`, keeping `revalidateTag(tag, "max")` for Route Handlers, Inngest jobs, and background updates.
4. Update `src/app/sitemap.ts` to call cached house data (`getCachedCustomerHousesBaseData()`).

### Phase 4 — Adopt `partialPrefetching: true`
1. Verify all public route `instant()` tests pass under Phase 0–3.
2. Enable `partialPrefetching: true` in `next.config.ts` (SafiHub currently has zero legacy `<Link prefetch={true}>` overrides to migrate).
3. Selectively evaluate `<Link prefetch={true}>` on high-intent house links in `/houses` if card-to-detail navigation warrants prefetching URL-specific house shells.

### Phase 5 — Authenticated Portals (Follow-up)
Walk `/account`, `/orders`, `/partner/[houseSlug]`, `/courier`, and `/admin` top-down to remove the 5 remaining `export const instant = false` opt-outs using the deferred `<AuthGate />` (`<Suspense fallback={null}>`) pattern from `next-cache-components-optimizer/reference/real-app-patterns.md`.

---

## 5. Quick-Reference Cheat Sheet

### 5.1 Cache Decision Tree
- **Per-user or secret-token data** (session, orders, `/track/[token]`) → **Uncached** inside tight `<Suspense>` with a layout-matching skeleton.
- **Public & tolerates staleness** (neighborhoods, zones, zone fees, catalog, approved house profiles, reviews, FAQ) → **`"use cache"`** + explicit `cacheLife("<profile>")` + `cacheTag(...)`.
- **Must reflect user's own write on next render** (Server Action mutation by partner/admin/customer) → **`updateTag(tag)`**.
- **Background/cross-user freshness** (webhooks, Inngest timers, general catalog) → **`revalidateTag(tag, "max")`**.
- **Must run per-request on whole route or non-deterministic leaf** (CSP nonce, `Date.now()`, `crypto.randomUUID()`) → **`await connection()`** inside tight `<Suspense>`.

### 5.2 Static Shell Hoist Checklist
1. Never `await cookies()`, `headers()`, `params`, or `searchParams` above UI that can be static or cached.
2. Never place a coarse `<Suspense>` above `<body>` or `{children}` in root layout.
3. Keep LCP headings and `<Image priority>` outside `<Suspense>` boundaries.
4. Hoist any element present in both fallback and resolved UI above `<Suspense>`.
5. Verify both initial load (`page.goto`) and soft nav (`<Link>` click) against a **production build** at desktop (`1280×800`) and mobile (`360px` / `390×844`) widths.

---

## 6. Implementation Status — Public & Auth Routes (Cookie-Based i18n)

### 6.1 Settled Architecture Decision
- **Cookie-Based `NEXT_LOCALE` Preserved (No `/[locale]` Segment):** Per product direction, SafiHub keeps `NEXT_LOCALE` cookie routing without a `/[locale]` route segment or `src/proxy.ts`.
- **`src/i18n/request.ts` Explicit-Locale Fast Path:** `getRequestConfig` checks `({ locale: explicitLocale })` before reading `cookies()`, allowing `"use cache"` helpers (`getCachedHomeFaqJsonLd`, `getCachedFaqPageData`) to invoke `getTranslations({ locale, namespace })` safely inside cached scopes.
- **Trade-off:** Initial-load static shells continue to wrap `{children}` at `<Suspense fallback={<RootShellFallback />}>` in `src/app/layout.tsx`, while **soft navigations** (`<Link>` clicks under `partialPrefetching: true`) prefetch and commit every public and auth App Shell immediately.

### 6.2 Implemented Changes
- **Next.js Config (`next.config.ts`):** Enabled `partialPrefetching: true`, added semantic `cacheLife` profiles (`staticContent`, `coverage`, `catalog`, `houses`, `reviews` — all `stale >= 300s`), and gated `experimental.exposeTestingApiInProductionBuild` behind `EXPOSE_TESTING_API=1`.
- **Data Cache Layer & Sitemap (`src/lib/cached-data.ts`, `src/services/house/customer-search.service.ts`, `src/app/sitemap.ts`):**
  - Split `getCustomerHousesBaseData()` (cached once via `getCachedCustomerHousesBaseData()`) from pure `applyCustomerHousesFilter()`, eliminating cache-key fragmentation per query/coordinates while keeping PostGIS `findHousesWithinRadius()` on-demand.
  - Replaced `safeCacheConfig` runtime wrappers with direct `cacheLife(...)` / `cacheTag(...)` calls inside `"use cache"` functions, backed by `src/test/next-cache-setup.ts` in `vitest.config.mjs`.
  - Updated `src/app/sitemap.ts` to call `getCachedCustomerHousesBaseData()` before `new Date()` so prerender builds cleanly without `HANGING_PROMISE_REJECTION`.
- **Immediate Read-Your-Own-Writes (`updateTag`):** Switched public-impacting Server Actions (`review.actions.ts`, `partner-review.actions.ts`, `admin-application.actions.ts`, `admin-settings.actions.ts`, `admin-house.actions.ts`, `admin-catalog.actions.ts`, `admin-coverage.actions.ts`, `house.actions.ts`) to `updateTag(...)`, keeping `revalidateTag(..., "max")` in services/Inngest/webhooks.
- **Public & Auth Route Shells:**
  - **Shared Chrome (`SessionNavbar`, `NavbarFallback`, `SessionCtaLink`):** Replaced shimmer pills with an interactive localized guest fallback (`NavbarFallback`) and interactive `/houses` fallback CTA (`RoleCtaLink`); removed redundant `await connection()` calls.
  - **Home (`/`):** Removed `<Suspense fallback={null}>` around `HomeNeighborhoodChecker` (already `"use cache"`) and cached FAQ JSON-LD via `getCachedHomeFaqJsonLd(locale)`.
  - **House Detail (`/houses/[houseSlug]`):** Added `generateStaticParams()` (57 active approved houses prerendered at `10m / 1h`), decoupled `getCurrentUser()` and `getHouseViewerContext()` into deferred `<Suspense>` leaves (`HouseReviewActionStream` with `PressingWriteReviewFallback`, and `UnapprovedHousePreview`), and enabled `prefetch={true}` on `MapHousePreview` while keeping 3G-light default App Shell prefetching on `HouseCard`.
  - **Directory, Apply, Coverage, FAQ, Track (`/houses`, `/partners/apply`, `/coverage`, `/faq`, `/track`):** Pushed breadcrumb JSON-LD `getTranslations()` into `<Suspense fallback={null}>`, aligned `/houses/loading.tsx` and `/coverage/loading.tsx`, removed `"partnerApply"` (3.5 KB) from `ROOT_STRIPPED_CLIENT_NAMESPACES` so `/partners/apply` renders synchronously without `ScopedIntlProvider`, hoisted `getCachedNeighborhoods()` on `/coverage`, and cached `/faq` data per locale.
  - **Auth (`/(auth)/*`):** Extracted `AuthFooterCopyright` in `src/app/(auth)/layout.tsx` and removed render-time `useSearchParams()` from `LoginForm` and `PasskeyLoginButton` (isolating only `LoginBanner` in `<Suspense fallback={null}>`).

### 6.3 Verification Summary
- **`EXPOSE_TESTING_API=1 pnpm build`:** Passed (`130/130` routes generated cleanly, 0 warnings, `57` house detail paths prerendered).
- **`@next/playwright` `instant()` (`e2e/06-public-auth-instant.spec.ts` + `instant-nav.rig.md`):** `15/15` tests passed (`56.6s`) across desktop (`1280×800`) and mobile (`390×844`).
- **Authenticated Portals (Next Phase):** `/house` and `/admin` remain ready for Phase 5 adoption (`export const instant = false` removal + deferred `AuthGate`).

### 6.5 Partner Workspace Adoption (`/partner`, `/partner/[houseSlug]/*`)
- **Layouts & Chooser (`src/app/partner/layout.tsx`, `src/app/partner/page.tsx`, `src/app/partner/[houseSlug]/layout.tsx`):**
  - Removed `export const instant = false` from `/partner` and `/partner/[houseSlug]` layout.
  - Wrapped `PartnerScopedIntl` (including `timeZone={BUKAVU_TIMEZONE}` and stripping `"admin"` + `"courier"` namespaces) inside `<Suspense fallback={<PartnerShellFallback />}>`.
  - Wrapped `PartnerChooserContent` (`guardHouseRoute()`) inside `<Suspense fallback={<PartnerChooserSkeleton />}>` on `/partner`, and wrapped `PartnerWorkspaceShell` (`guardHouseRoute({ houseSlug })` enforcing AC 23 404 before rendering shell or `{children}`) inside `<Suspense fallback={<PartnerShellFallback />}>`.
- **Order & Workspace Sub-Pages (`/partner/[houseSlug]/*`):**
  - Hoisted client headers (`PartnerOrdersHeader`, `PartnerCatalogueHeader`, `PartnerSettlementsHeader`) above `<Suspense>` on `/orders`, `/catalogue`, and `/settlements` (with a tight `<Suspense>` leaf for `<PartnerCatalogueAction />` `RequestItemModal`).
  - Cached global catalog tables `getCachedMasterItems()` and `getCachedMasterFabrics()` in `src/lib/cached-data.ts` (`cacheLife("catalog")`, `cacheTag(CACHE_TAGS.catalogItems)`) for Settings -> Exclusions (`ExclusionsTabSection`).
  - Wrapped `PartnerOrderDetailContent` inside `<Suspense fallback={<PartnerOrderDetailSkeleton />}>` and deferred R2 presigned URL signing into `<Suspense fallback={<OrderPhotosSkeleton />}>` on `/partner/[houseSlug]/orders/[id]`.
  - Added `loading.tsx` files reusing existing skeletons and hoisted headers across all 8 `/partner/[houseSlug]/*` routes, plus authenticated `instant()` coverage in `e2e/08-partner-instant.spec.ts`.

### 6.4 Legal, Customer App & Courier Portal Adoption (`/(legal)`, `/cart`, `/checkout`, `/account`, `/notifications`, `/orders`, `/courier`)
- **Legal (`/(legal)/consent` + `privacy`, `terms`, `security`):** Converted `LegalPageHeader`, `LegalPageSkeleton`, and the four `Consent*` section components to client-bundled translations (`useTranslations`) and removed the coarse `<Suspense>` wrapper on `/consent` so all four legal pages commit complete static `<article>` shells on soft navigation.
- **Account & Checkout Layouts (`src/lib/i18n/scoped-intl-provider.tsx`):** Removed lightweight `"account"` (2.9 KB) and `"checkout"` (3.8 KB) namespaces from `ROOT_STRIPPED_CLIENT_NAMESPACES` (keeping bulky `"admin"`, `"house"`, `"courier"` stripped) and made `src/app/account/layout.tsx` + `src/app/checkout/layout.tsx` synchronous pass-through layouts.
- **Cart & Checkout (`/cart`, `/checkout`):** Removed redundant `<Suspense>` around client `<CartView />`, hoisted cached `getCachedNeighborhoods()` above `<Suspense>` on `/checkout`, and aligned `cart/loading.tsx` and `checkout/loading.tsx` with `SessionNavbar`, semantic `bg-background`, and `Footer`.
- **Account, Notifications & Orders (`/account`, `/notifications`, `/orders`, `/orders/[orderId]`, `/orders/[orderId]/dispute`):**
  - Marked all five translation-reading skeleton components (`AccountSkeleton`, `NotificationsSkeleton`, `OrdersListSkeleton`, `OrderDetailSkeleton`, `DisputeSkeleton`) with `"use client"` so `<Suspense>` and `loading.tsx` boundaries prerender without reading server `cookies()`.
  - Hoisted `AccountPageHeader` (`getCachedNeighborhoods()` served list included) and `OrdersPageHeader` above `<Suspense>` on `/account` and `/orders`, keeping `getCurrentUser()` + `redirect()` inside the deferred `<Suspense>` content leaf.
  - Aligned `loading.tsx` files across `/account`, `/notifications`, `/orders/[orderId]`, and `/orders/[orderId]/dispute`, and switched `updateProfileAction` (`src/actions/customer-account.actions.ts`) to `updateTag(CACHE_TAGS.userSession(user.id))`.
- **Courier Workspace (`/courier/*`):** Removed `export const instant = false` from `src/app/courier/layout.tsx`, isolated `CourierScopedIntl` (`COURIER_CLIENT_NAMESPACES` + `BUKAVU_TIMEZONE`) behind `<Suspense fallback={<CourierShellFallback />}>`, deferred `guardCourierRoute()` in `AuthenticatedCourierHeader` (`<Suspense fallback={<CourierHeader />}>`), and wrapped all five courier pages (`/courier`, `/cash`, `/history`, `/account`, `/missions/[missionId]`) in `<Suspense>` with their matching skeletons while keeping `guardCourierRoute()` on every server query leaf.
