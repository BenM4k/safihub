# SafiHub

> On-demand laundry & dry-cleaning marketplace in **Bukavu, DRC**.

You are building SafiHub, the laundry marketplace described in product-spec.md.
The product name is "SafiHub" everywhere: page titles, web manifest, emails, notifications.

Rules

- product-spec.md is the source of truth. Never change anything marked Decided.
  If the spec is ambiguous or contradicts itself, ask instead of guessing.
- Stack: Next.js (App Router, TypeScript), Drizzle ORM, PostgreSQL (with PostGIS) on Neon,
  better-auth, Zod, react-hook-form, Zustand, next-intl, `@ui-sdk/core` & `@ui-sdk/react`, MapLibre GL (`maplibre-gl`, `react-map-gl/maplibre`), Vitest. Do not add other dependencies without asking.
- UI SDK: Before using `@ui-sdk/*`, follow the `ui-sdk` skill and read `node_modules/@ui-sdk/react/docs/llms.txt`. To build a custom primitive, search `node_modules/@ui-sdk/react/docs/core.md` by heading and read `docs/rendering.md` next to it.
- All business rules live in server-side domain code (Server Actions or route
  handlers calling shared functions). The UI never computes prices, fees or
  availability. The client sends identifiers and quantities only.
- Check role and ownership on every server action and query. House queries use a
  restricted projection that never includes the customer's phone or street address.
- Money: integers only, with the currency stored on the order. Base currency is CDF.
  Freeze prices, commission, delivery fee and exchange rate on the order.
- Time: server clock only. Store UTC, display in Africa/Lubumbashi.
- Every order status change goes through the transition function and writes an
  order_events row. Invalid transitions are rejected.
- Mobile first: low-end Android on 3G. Keep pages light and avoid heavy libraries.
- Web app first: no service worker outside the courier area until a role needs it. PWA layers are added by role (courier offline before the pilot, house push at or after the pilot start). Build courier screens on a local data layer (Zustand with IndexedDB, fed by JSON from the server) so offline can be added without a rewrite.
- All user-facing text goes through next-intl, in French and Swahili.
- Every task adds or updates tests. Before finishing, run lint, type check and Vitest tests.
- Make small commits, one per task. Do not refactor unrelated code.

---

## 1. Domain Overview

- **Model:** Customer selects nearby laundry house $\rightarrow$ courier collects laundry $\rightarrow$ house cleans it $\rightarrow$ courier delivers it back clean.
- **Actors:**
  - `Customer`: Orders laundry, tracks status, approves price adjustments, pays cash on delivery.
  - `Laundry House`: Sets prices per item/fabric/service, opening hours & capacity, confirms reception count, cleans laundry.
  - `Courier`: Executes pickup and delivery missions, counts items on-site, captures condition/proof photos, collects cash, syncs offline.
  - `Admin`: Dispatches missions, manages catalogue/coverage/fees, enters manual phone/WhatsApp orders, reconciles daily cash, settles houses.
- **Currency:** Congolese Francs (**CDF**) integer minor units. USD accepted at an admin-set rate frozen at order creation.

---

## 2. Locked-In Domain Invariants

These domain rules govern all business logic in SafiHub and must never be violated:

1. **Single Canonical Order Validation:** The server recalculates all item prices from `house_items`, delivery fees from `zone_fees`, and commissions from `houses`. Client numbers are never trusted. The same validation function (`src/services/order/validation.ts`) powers customer checkout, admin manual order entry, and future bots.
2. **Idempotency Everywhere:** Checkout submissions require client-minted UUIDs in `orders.idempotency_key` to prevent duplicate orders on unstable 3G networks. Courier offline sync uses client mutation IDs.
3. **Strict Customer Privacy Firewall:** House queries must use restricted projections that **never** include customer phone numbers or street landmarks (first name and neighborhood only). Couriers only see phone/landmarks during active assigned missions.
4. **Opening-Hours Aware Timers:** The 45-minute house acceptance deadline and 1-hour reception conforming window **only tick during house opening hours** (timers pause overnight/closures).
5. **Three-Point Item Count & Approvals:**
   - Declaration (customer) $\rightarrow$ Pickup count (courier + customer) $\rightarrow$ Reception count (house).
   - Count/fabric gaps trigger price adjustments that require explicit customer approval before washing begins.
   - Non-accepted/excluded items are marked `returned`, deducted from total (no cleaning fee), and returned with delivery.
6. **Append-Only Cash Ledger & Courier Ceilings:** Cash on delivery is recorded in `cash_ledger`. Couriers holding unremitted cash above their `cashCeiling` are locked from accepting new delivery missions until settled with admin.
7. **Direct Client Storage (Cloudflare R2):** Condition and delivery photos upload directly from client devices via short-lived presigned URLs (zero server streaming). Photos are compressed on-device (< 1280px, WebP < 300KB).
8. **Courier Offline First:** Courier mission execution (counts, photos, cash) must function offline (Zustand + IndexedDB) and replay safely on reconnection.
9. **Mandatory Multilingual Coverage (FR/EN/SW):** Every user-facing UI element, route, feature, modal, toast, and error message must be localized across French (`fr`), English (`en`), and Swahili (`sw`) using `next-intl`. Key parity across `messages/{fr,en,sw}.json` is strictly maintained and type-checked via `IntlMessages`. The locale is persisted in a cookie (`NEXT_LOCALE`) toggled via a bottom-right floating circular widget.
10. **Dual-Zone Courier Coverage & Dynamic Slot Feasibility (AC 20):** A courier serves a house by covering both the house's facility zone and the customer's delivery zone in `courier_zones`. Pickup slots are dynamically generated on the server (4 standard Bukavu windows: 08–10, 10–12, 14–16, 16–18) and only offered when at least one active on-shift courier covers both zones.
11. **Core Web Vitals & Lazy Hydration Mandate:**
   - **Translation Bundle Isolation:** Bulky portal translation namespaces (`admin` ~63KB, `house` ~47KB) MUST NOT be loaded into the root client messages dictionary. Sub-layouts (`/admin/layout.tsx`, `/partner/layout.tsx`) provide them via nested `NextIntlClientProvider`, reducing the client translation bundle by >76% for public routes.
   - **On-Demand Dialog Splitting:** Non-immediate modals, dialogs, drawers, and sheets MUST be dynamically imported with `next/dynamic` (`{ ssr: false }`) and conditionally rendered with state guards (`{isOpen && <DynamicModal ... />}`). Never mount inactive modals into the DOM tree.
   - **LCP Image Preloading:** Above-the-fold hero and card images MUST use Next.js `<Image priority sizes="..." />` to emit immediate `<link rel="preload" as="image">` tags in the HTML `<head>`. Raw `<img>` elements are forbidden outside of Satori OG generators and email HTML templates.
   - **Heavy Library Deferral:** Heavy third-party bundles (e.g. MapLibre GL ~1.1MB, `driver.js`) must never load into the SSR critical path or block initial hydration; they must be deferred behind explicit user action or `requestIdleCallback`. No layout timers (`setTimeout`) that cause forced DOM reflows.


---

## 3. High-Level Architecture

```text
src/
  app/          # Next.js App Router (thin routes, server components, role layouts)
    (auth)/     # Login, register, forgot-password
    (customer)/ # Landing, houses, cart, checkout, orders, public /track/[token]
    partner/    # Dynamic partner workspace: /partner/[houseSlug] (membership guard)
    partners/   # Public partner applications: /partners/apply
    courier/    # Courier PWA (role guard): active missions, cash held, offline sync
    admin/      # Operations console (admin guard): dispatch, manual entry, applications, cash, settlements
    api/        # auth/[...all], inngest, storage presigned URLs, webhooks/whatsapp
  components/   # React components (<= 150-200 lines): ui/ (@ui-sdk/react), customer/, house/, courier/, admin/
  actions/      # Server actions (Zod validation + auth check -> calls services)
  services/     # Pure business logic & orchestration (order, pricing, coverage, cash, storage, auth, whatsapp)
  dal/          # Data Access Layer (THE ONLY layer importing Drizzle / db)
  inngest/      # Background jobs: acceptance timer, auto-conforming reception, reminders, whatsapp notifications
  lib/          # Result (ok/err), cache tags ("use cache"), validations, Bukavu date/currency utils
  styles/       # Tailwind v4 design system: tokens, base, layout/controls/surfaces utilities
```

---

## 4. Subsystem Documentation Index

For exhaustive schemas, state transitions, algorithms, and workflows, consult [`docs/`](./docs/):

| Topic                         | Document                                                                       | Contents                                                                                                  |
| :---------------------------- | :----------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **Product Specification**     | [`docs/product-spec.md`](./docs/product-spec.md)                               | Complete master product spec (v9.7), Bukavu context, unit economics, actor definitions.                   |
| **Architecture & Layering**   | [`docs/architecture-and-layering.md`](./docs/architecture-and-layering.md)     | Three-tier layering, `Result` types, shared validation engine, Inngest jobs, Cache Components.            |
| **Database & Models**         | [`docs/database-and-models.md`](./docs/database-and-models.md)                 | Drizzle schemas (28 tables), strict DAL isolation, integer currency minor units, migrations.              |
| **Auth & Security**           | [`docs/auth-and-security.md`](./docs/auth-and-security.md)                     | better-auth setup, 4 roles, customer privacy firewall, guest tokens, delivery verification code.          |
| **Order Engine & Lifecycle**  | [`docs/order-engine-and-lifecycle.md`](./docs/order-engine-and-lifecycle.md)   | State machine, transitions matrix, opening-hours timers, 3-point count, price adjustments.                |
| **Coverage & Zones**          | [`docs/coverage-and-zones.md`](./docs/coverage-and-zones.md)                   | 3-level coverage model, zone fee matrix, distance level caps, demand requests backlog.                    |
| **Cash Ledger & Settlements** | [`docs/cash-ledger-and-settlements.md`](./docs/cash-ledger-and-settlements.md) | Cash on delivery, append-only `cash_ledger`, courier ceiling lockouts, daily reconciliation, settlements. |
| **File Storage & Photos**     | [`docs/file-storage-and-photos.md`](./docs/file-storage-and-photos.md)         | Cloudflare R2 presigned URLs, client compression (< 300KB), 90-day retention, offline queue.              |
| **UI & Frontend**             | [`docs/ui-and-frontend.md`](./docs/ui-and-frontend.md)                         | Mobile-first 360px design, `@ui-sdk/react` mandate, Server vs Client leaves, courier PWA, bilingual next-intl.  |
| **Cache Components & PPR**    | [`docs/cache-components-guide.md`](./docs/cache-components-guide.md)           | Next.js 16 Cache Components, `next/root-params` i18n, public-route audit, Partial Prefetching & `instant()` rig. |
| **Testing & Troubleshooting** | [`docs/testing-and-troubleshooting.md`](./docs/testing-and-troubleshooting.md) | Vitest test runner commands, quality gates, 16 gotchas & traps.     |
