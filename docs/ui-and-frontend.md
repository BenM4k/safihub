# UI & Frontend Architecture Guide

This document describes SafiHub's frontend engineering standards, component boundaries, mobile-first design system, PWA and offline architectures, and localization in French and Swahili.

---

## 1. Component Standards & `@ui-sdk/react` Mandate

SafiHub enforces strict design consistency using Tailwind CSS v4 and `@ui-sdk/react` primitives (`@ui-sdk/core` + `@ui-sdk/react`).

### 1. Component Size & Decomposition (Primary Constraint)

- **Line Limit:** No single component file should exceed **~150–200 lines**. If a component grows past this, decompose it immediately into co-located subcomponents, parts, or custom hooks.
- **Single Responsibility:** Separate layout/data assembly from interactive controls.
- **Composition over Configuration:** Prefer small composed components passed as children/props over massive components with dozens of conditional props.

### 2. Mandatory `@ui-sdk/react` Primitives

- Always compose official `@ui-sdk/react`-backed components in `src/components/ui/` (`DropdownMenu`, `Dialog`, `Sheet`, `Button`, `Badge`, `Input`, `Select`, `Card`, `Tabs`, `Switch`, `AlertDialog`, `Accordion`, `Collapsible`, `Popover`, `Tooltip`, `Carousel`, `Field`, `Toast`).
- **No Handwritten Overlays:** Building ad-hoc custom modal sheets, dropdowns, or tooltips using raw `useState` and manual floating coordinate math is **strictly forbidden**.

### 3. `@ui-sdk` Adoption & Agent-Ready UI (WebMCP)

- All interactive UI primitives in `src/components/ui/` (`Accordion`, `AlertDialog`, `Avatar`, `Button`, `Checkbox`, `Collapsible`, `Dialog`, `DropdownMenu`, `Input`, `Label`, `Popover`, `Progress`, `RadioGroup`, `ScrollArea`, `Select`, `Separator`, `Sheet`, `Switch`, `Tabs`, `Textarea`, `Toggle`, `ToggleGroup`, `Tooltip`) are built on `@ui-sdk/core` and `@ui-sdk/react` (zero Radix dependencies) and styled with SafiHub's Tailwind v4 design tokens (`data-slot`, `data-checked`, `data-open`, `data-selected`, etc.).
- `@layer ui-sdk;` is declared at the top of `src/app/globals.css` above `@import "tailwindcss";` so Tailwind utilities always take precedence.
- `src/lib/ui-agent.ts` and `src/components/common/ui-agent-bridge.tsx` (mounted dynamically in `ClientShellAddons`) expose `createAgent` and browser WebMCP tools (`registerTools`), enforcing human confirmation for controls marked with `data-agent-confirm`.
- Component and agent-readiness tests use `src/test/ui-sdk-setup.ts` (`__UI_SDK_STRICT__ = true` + jsdom stubs) with `// @vitest-environment jsdom`.

---

## 2. Design System (Tailwind v4, CSS-first)

No `tailwind.config` — everything lives in CSS. `src/app/globals.css` imports, in order:

| File | Contents |
| :--- | :------- |
| `src/styles/tokens.css` | Raw palettes (`lagoon` primary, `mint`, `citrus`, `coral`, `ink` neutrals), semantic roles in `:root`/`.dark` (`background`, `foreground`, `card`, `popover`, `primary`, `muted`, `accent`, `border`, `ring` + `heading`, `surface`, `primary-soft`, `highlight`, `success/warning/destructive(-soft)`), fluid type scale (`text-display`, `text-h1…h4`, `text-lead`), spacing (`gutter`, `section`, `section-sm`, `touch`), containers (`max-w-page/narrow/prose-tight`), radii (`rounded-control/card/panel`), shadows (`soft/card/lift/nav/glow`), `ease-soft`, `animate-fade-up/in`, `xs` (360px) breakpoint, class-based `dark:` variant. |
| `src/styles/base.css` | Element defaults: Plus Jakarta Sans, heading sizes/weights/balance, focus ring, selection, tabular numerals for `data`/`time`/`.tabular`, reduced-motion. |
| `src/styles/layout.css` | `container-page/narrow/prose`, `section(-sm)`, `stack(-n)`, `cluster(-n)`, `grid-auto-{container}` / `grid-auto-[14rem]`, `split`, `touch`. |
| `src/styles/controls.css` | `btn` + variant (`btn-primary/secondary/contrast/outline/ghost/warm/destructive`) + size (`btn-sm/lg/icon/block`); `link`, `link-quiet`, `link-arrow`. |
| `src/styles/surfaces.css` | `card`, `card-interactive`, `panel`, `surface-float`, `glass`, `bg-brand`, `bg-wash(-warm)`, `text-gradient`, `orb`, `eyebrow`, `icon-tile(-soft)`. |
| `src/styles/motion.css` | Micro-interaction utilities: `.hover-lift`, `.press`, `.img-zoom` adhering to reduced-motion and touch-safe interaction. |
| `tw-animate-css` | Tailwind v4 animation package restoring standard `animate-in`, `fade-in`, `slide-in-from-*` primitives with GPU acceleration. |

**Rules**

- Components use **semantic** tokens (`bg-primary`, `text-heading`, `text-muted-foreground`, `border-border`); raw palettes only for illustrations/charts.
- Buttons compose `btn btn-<variant> btn-<size>`. Variants only set `--btn-*` custom properties, so class order never matters. Mark trailing arrows with `data-icon="trailing"` for the hover nudge. `Button` cva variants in `src/components/ui/button.tsx` map onto these design tokens.
- All buttons are ≥ 44px tall; hover effects are wrapped in `@media (hover: hover)` so touch devices never get sticky hover.
- Headings are heavy (700–800) with tight negative tracking; body is 16px / 1.6; lead copy 17–20px / 1.65.
- Decorative glows (`orb`) use radial gradients, **not** `filter: blur()`, to stay cheap on low-end Android GPUs.
- Elevation is soft and large (`shadow-card`, `shadow-lift`); borders are 1px `border-border`; cards 24px radius, panels 32px (≥ md), controls 12px.

---

## 3. Server vs. Client Component Boundaries

SafiHub follows modern Next.js 16.4 and React 19 architecture:

- **Server Components by Default:** All layouts and route `page.tsx` files are Server Components.
- **Push `"use client"` to Leaves:** Wrap only the interactive leaf elements (e.g. cart quantity stepper, offline mission sync toggle, camera capture modal) with `"use client"`. Never convert an entire page into a Client Component.
- **Server Data Fetching:** Never fetch data in a Client Component if it can be fetched on the server and passed down as props.
- **Async Route Params:** In Next.js 16, route parameters and query strings are promises. Always `await params` and `await searchParams` before accessing properties.
- **Form Architecture & Validation (`react-hook-form` + `Zod`):** Interactive forms use `react-hook-form` with `@hookform/resolvers/zod` and centralized Zod schemas (`src/lib/validations/`) for instant client-side validation. Empty or invalid submissions are blocked before dispatching network requests, displaying localized inline errors (`next-intl`). Valid data dispatches to Server Actions wrapped in React 19 transitions (`useTransition`).
- **Suspense Boundaries:** Wrap dynamic request-time reads tightly in `<Suspense>` so the surrounding page shell prerenders as a static shell.

---

## 4. Mobile-First Engineering for Bukavu Context

- **Screen Dimensions:** Optimized for small viewports starting at **360px width** (typical low-end Android smartphones running Chrome or Samsung Internet).
- **Touch Targets:** All interactive controls (buttons, quantity toggles, slot selectors) must maintain a minimum touch target size of **44px $\times$ 44px**.
- **Input Typography (16px Mobile Minimum):** All text inputs, email, password, phone, number, and textarea fields must maintain a minimum font size of **16px (`1rem` / `text-base`)** on mobile viewports (< 640px) to prevent iOS Safari and mobile browsers from triggering unwanted automatic viewport zooming on focus.
- **Performance Budget:** Customer ordering pages (neighborhood selection, house listing, cart, checkout) must transfer **under 200 KB** total payload and render interactively in under 5 seconds over a throttled 3G profile.
- **Pull-to-Refresh over Polling:** To conserve expensive mobile data for users, inboxes and order lists use pull-to-refresh or explicit refresh buttons rather than aggressive background polling intervals.

---

## 5. PWA Progressive Enhancement & Courier Offline Architecture

SafiHub adopts a role-specific progressive enhancement strategy:

### 1. Web App First

- All roles access SafiHub as a standard responsive web application.
- Web app manifest and icons are configured from day one to support "Add to Home Screen".

### 2. Courier Offline Mode (Service Worker + IndexedDB)

- **Local State Store:** Built with **Zustand** using an **IndexedDB** persistence adapter (`idb-keyval`).
- **Cached Shell:** The courier service worker pre-caches the courier app shell and active mission list.
- **Action Queue:** While disconnected:
  - Item count changes, condition notes, and cash collections are appended to a local offline action queue with UUID mutation IDs.
  - Photos are saved as compressed `Blob`s in IndexedDB.
- **Background Synchronization:** When network connectivity is restored, the queue replays operations in chronological order against Server Actions, updating the UI in real time.

### 3. House Web Push Notifications

- Partner laundry facilities receive push notifications (`web-push`) when new orders arrive, ensuring the 45-minute acceptance deadline is not missed.

---

## 6. Localization & Internationalization (`next-intl`)

SafiHub serves a multilingual user base in Bukavu and internationally, supporting **French (`fr`)**, **English (`en`)**, and **Swahili (`sw`)**:

- **Mandatory Invariant:** Every new page, feature, dialog, modal, form validation, and error message MUST handle translations across all 3 languages. Never hardcode raw user-facing copy or error strings in code.
- **Cookie-Based Language Switching:** The active locale is stored in a cookie (`NEXT_LOCALE`), keeping route URLs clean (e.g. `/houses` instead of `/fr/houses`). The switcher is rendered as a floating circular widget at the bottom-right of the screen.
- **Catalogue Multilingual Storage:** The master catalogue stores names in French and Swahili (`items.nameFr`, `items.nameSw`, `fabrics.nameFr`, `fabrics.nameSw`).
- **Message Catalogues:** Application copy and error messages are synchronized across `messages/fr.json`, `messages/en.json`, and `messages/sw.json` with strict key parity.
- **Compile-Time Type Safety:** Augmentation via `src/types/global.d.ts` (`IntlMessages`) ensures typed keys and catches missing translation keys at build time.
- **Usage:**
  - Client Components: `useTranslations("namespace")`
  - Server Components / Actions: `const t = await getTranslations("namespace")`
  - Error Boundaries & Error Messages: Dedicated `errors` namespace for technical disruptions, input validations, network errors, and auth failures.


---

## 7. Cache Components & Revalidation

- **Data-Level Caching (`"use cache"`):** Reusable DAL fetchers in `src/lib/cached-data.ts` are declared with `"use cache"` and register semantic cache tags via `cacheTag(tag)`.
- **Canonical Tags (`src/lib/cache-tags.ts`):** `catalog:items`, `coverage:zones`, `house:<houseId>`, `order:<orderId>`, `admin:dispatch`.
- **Targeted Invalidation:** Server actions call `revalidateTag(tag, "max")` after mutations, avoiding broad `revalidatePath` calls.

---

## 8. House Portal Interface (`/house`)

The partner laundry facility portal enables house managers and staff to manage daily operations directly from a mobile device (360px+) or desktop.

### 1. Routes & Pages
- **`/house` (Dashboard - Task 4.1):** Orders waiting for acceptance with live countdown timer (`AcceptanceTimer`), today's workload (orders waiting, in processing/washing, ready for delivery, delivered today), and daily capacity progress meter. Data strictly scoped to authenticated house.
- **`/house/orders` (Order Management - Task 4.2):** Filter tabs (`all`, `created`, `washing`, `ready`, `delivered`), listing orders under the restricted customer projection (AC 15).
- **`/house/orders/[id]` (Order Detail - Tasks 4.2 & 4.3):**
  - Customer Privacy Firewall (AC 15): first name and neighborhood only. Strictly NO customer phone number and NO street address.
  - Accept or reject with mandatory reason. Rejection keeps customer's cart.
  - Three-point reception count (AC 10): count received items against customer declaration, discrepancy reporting, flagging non-accepted items as `returned` (deducted from cleaning fee).
  - One-tap "Mark as Ready" button transitioning order from `washing` to `ready`.
- **`/house/catalogue` (Catalogue & Prices - Task 4.4):** View services $\times$ items $\times$ fabrics matrix, set prices (CDF) and availability (`isActive`). Submit new item/fabric requests to platform admin. Invariant: price changes affect new orders only (frozen pricing invariant).
- **`/house/hours` (Hours & Closures - Task 4.5):** Weekly schedule editor (weekdays 1–7 with opensAt/closesAt, closed days) and temporary closures manager (holidays, maintenance).
- **`/house/coverage` (Coverage - Task 4.5):** Neighborhood coverage selector with distance level enforcement. Invariant: neighborhoods with distance level > house maximum limit cannot be selected and are strictly disabled.
- **`/house/settings` (Settings - Task 4.5):** Daily capacity (`dailyCapacity`), temporary emergency pause (`isPaused`, `pausedUntil`), minimum order amount (`minimumOrderAmount`), contact phone, address note, and exclusions manager (`house_exclusions`).

---

## 9. Customer Laundry House Discovery & Service Selection (`/houses` & `/houses/[houseId]`)

SafiHub separates customer house browsing from partner operations:

### 1. Customer Search & Proposal (`/houses`)
Faithful reproduction of `public/ref/house-search.png`:
- **Top Search & Filter Bar:** Search input by neighborhood/commune, filter pills (Services, Max Price / Min Order, Turnaround, Open Now toggle), "All filters" sheet, "List / Map" view toggle, and "Save search" / neighborhood opening alert dialog.
- **Split-View Architecture:**
  - **Left Panel (Cards Grid):** Proposes multiple verified laundry houses matching filters with storefront photos, live opening badges, minimum order in CDF, specs row (turnaround hours, daily capacity, rating $\ge 4.8\bigstar$), and direct link to service selection.
  - **Right Panel (Interactive Bukavu Map):** Lazy-loaded MapLibre GL WebGL vector map (`react-map-gl/maplibre`) backed by OpenFreeMap (Plan) and optional MapTiler (Satellite), bounded to Bukavu (`ST_MakeEnvelope(28.75,-2.60,28.95,-2.40,4326)`). Displays price-pin markers at PostGIS coordinates (`COALESCE(houses.location, neighborhoods.centroid)`). Clicking a marker highlights the corresponding card and opens a floating preview card.
- **Mobile First:** On viewports $< 1024$px, a floating bottom pill button toggles between Card List and Map view seamlessly; MapLibre JS/CSS is not downloaded on mobile until the user switches to Map view.

### 2. Service & Item Selection (`/houses/[houseId]`)
- **House Profile Header:** Banner, neighborhood, rating, today's opening hours, turnaround guarantee, minimum order amount, and back link to `/houses`.
- **Exclusions Warning Banner:** Displays any items or fabrics excluded by the house (`house_exclusions`) with reasons.
- **Service Tabs:** "All Services", "Lavage & Pliage", "Repassage uniquement", "Nettoyage à sec", "Express (24h)".
- **Item Grid:** Grouped by garment category with item name, fabric pill, unit prices in CDF & USD, and quantity steppers (`[-] count [+]`). Non-accepted items are disabled with an exclusion badge.
- **Single-House Cart Drawer:** Sticky floating bottom bar tracking cart count, subtotal, and live progress toward the house's minimum order threshold with "Order Now" action.

---

## 10. Core Web Vitals, PageSpeed & Chunk-Splitting Architecture

To maintain high PageSpeed Insights scores (90+ mobile & desktop) and adhere to Locked-In Invariant 11 across all customer, courier, partner, and admin routes, SafiHub enforces five core performance patterns:

### 1. Translation Bundle Isolation via Nested Providers
- **Problem:** Monolithic `messages/{fr,en,sw}.json` translation dictionaries exceed 460KB uncompressed, with `admin` (~63KB) and `house` (~47KB) portal namespaces making up >70% of the payload. Sending them on public routes severely degrades initial mobile parse and execute times.
- **Pattern:**
  - `src/app/layout.tsx` strips `admin` and `house` from the root client dictionary, transferring only ~107KB to public customer routes (>76% reduction).
  - `src/app/admin/layout.tsx` and `src/app/partner/layout.tsx` inject their respective namespaces via nested `<NextIntlClientProvider messages={{ admin: ... }} />`.
  - Non-critical client-only shell widgets (`CustomerBottomNav`, `LanguageSwitcher`, `Toaster`) are isolated in `src/components/common/client-shell-addons.tsx` and loaded dynamically (`ssr: false`).

### 2. On-Demand Dynamic Modal & Sheet Splitting
- **Problem:** Static imports of dialogs, drawers, and modal sheets cause React to include heavy form libraries, date pickers, and mutation actions in the initial page chunk, executing hydration work even when the dialog is closed.
- **Pattern:**
  - Non-immediate overlays MUST be imported dynamically:
    ```tsx
    const RequestItemDialog = dynamic(
      () => import("./request-item-dialog").then((m) => m.RequestItemDialog),
      { ssr: false }
    );
    ```
  - Overlays MUST be guarded by open state:
    ```tsx
    {isOpen && <RequestItemDialog isOpen={isOpen} onClose={() => setIsOpen(false)} />}
    ```
  - Standardized across all workspaces:
    - **Partner:** `RequestItemDialog`, `BulkToolsModal`, `SaveConfirmDialog`, `DeselectImpactDialog`, `ZeroCoverageDialog`, `CoverageExtensionTicketDialog`, `ClosureModal`, `HolidaysImportModal`, `PartnerOrderDetailSheet`, `PartnerOrderTicketDialog`, `PartnerOrderRejectDialog`, `PartnerOrderIssueDialog`, `ExclusionSheet`, `InviteModal`, `PayoutDetailSheet`, `SupportTicketDialog`, `StatementModal`, `PayoutReceiptModal`.
    - **Customer:** `PressingLightbox`, `PressingReviewFormDialog`, `SwitchHouseDialog`, `PriceChangeModal`, `OrderReviewModal` (two-step checkout review-then-confirm modal summarizing server-estimated items, delivery fee, pickup slot, address, and cash-on-delivery payment before order creation).
    - **Admin:** `OrderDetailsSheet`, `OrderReassignDialog`, `OrderCancelDialog`, `DispatchOrderDetailsSheet`, `DispatchCallOutcomeModal`, `DispatchReassignDialog`, `NeighborhoodCentroidDialog`.
    - **Courier:** `ConflictResolutionDialog`, `PickupFailureDialog`, `DeliveryFailureDialog`.

### 3. Immediate LCP Discovery & Next.js `<Image>` Mandate
- **Problem:** Unoptimized raw `<img>` tags or lazy-loaded hero images cause high Largest Contentful Paint (LCP) delays, layout shifts, and wasted bandwidth on 3G networks.
- **Pattern:**
  - The primary above-the-fold image on any route MUST use Next.js `<Image>` with `priority` and responsive `sizes`:
    ```tsx
    <Image
      src={coverUrl}
      alt={title}
      fill
      priority
      sizes="(max-width: 768px) 100vw, 1200px"
      className="object-cover"
    />
    ```
  - Next.js automatically emits a high-priority `<link rel="preload" as="image">` in the document `<head>`, enabling the browser to begin fetching the LCP asset before the client JS bundle has even loaded or parsed.
  - Raw `<img>` elements are strictly banned except inside `@vercel/og` Satori image templates and HTML email templates.

### 4. Heavy Third-Party & WebGL Library Isolation
- **MapLibre GL (~1.1MB bundle + CSS):** Must never be imported statically on initial page loads.
  - On `/houses`: Defer MapLibre inside `BukavuInteractiveMap` (`ssr: false` with fallback `<MapSkeleton />`), preventing it from blocking the cards list paint.
  - On `/settings` and `/admin/houses`: Defer `LocationPicker` (`ssr: false`), preventing MapLibre from being bundled into general account/house settings.
- **Driver.js & Tour Runners:** Dynamically import `PartnerTourRunner` (`ssr: false`) to avoid blocking partner workspace hydration with onboarding tour logic.

### 5. Elimination of Forced Reflows
- Never read geometric DOM properties (`offsetWidth`, `getBoundingClientRect`, `offsetHeight`) inside arbitrary layout timers (e.g. `setTimeout(..., 150)`).
- When scheduling layout measurements or post-mount checks, use `requestIdleCallback` (with a `setTimeout` fallback for non-supporting browsers) so measurements execute only after styles, web fonts, and layouts have stabilized without causing layout thrashing.
