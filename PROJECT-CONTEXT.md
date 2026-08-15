# PROJECT CONTEXT — AI Shopping Finder

> **How to use this document:** paste the whole thing into ChatGPT as your first
> message, then ask your question at the end. It describes the entire project as
> it exists today: the product, the business model, the tech stack, the
> architecture, every directory, the full database schema, the conventions the
> code follows, and exactly what is and is not built yet.

---

## 0. Suggested opening prompt for ChatGPT

> I'm building the project described below. It's a Next.js 15 / TypeScript /
> Prisma / PostgreSQL application. Phase 1 (foundation, database, auth, landing
> page) is complete; Phases 2–5 are not started. Read the full context, then
> help me with: **[your question here]**.
>
> Please follow the existing architecture and conventions exactly — the
> layering rules, the Server Action factory, the repository pattern, the
> Mongolian-first i18n approach, and the "no fabricated marketplace APIs" rule.
> If you think a convention is wrong, say so explicitly rather than quietly
> deviating from it.

---

## 1. The product

**Tagline:** Upload a photo. Find the cheapest price worldwide. Order directly to Mongolia.

**What it does, end to end:**

1. A customer uploads a photo of any product.
2. AI (vision model) identifies the exact product from the image.
3. The platform searches worldwide marketplaces (Amazon, eBay, AliExpress,
   Taobao, Temu, Rakuten, etc.) and compares prices.
4. It shows the **true landed cost in Mongolia** — product price + international
   shipping + customs duty + import VAT + our service fee — as one clear number
   in Mongolian tögrög (MNT).
5. If the customer approves, **we buy the item overseas on their behalf**,
   import it, clear customs, and deliver it to their address in Mongolia.
6. The customer tracks the order through every stage.

**What it explicitly is NOT:**

- Not an e-commerce store. We hold no inventory.
- Not a marketplace. We sell nothing of our own.

**Revenue model:** service fee (commission), shipping margin, customs handling,
and premium membership tiers.

**Target market:** Mongolia. The interface is **Mongolian-first** — Mongolian
Cyrillic is the product's native language, not a translation of an English
original. English is planned but not yet implemented.

**Pricing tiers** (commission on order value, matching the `ServiceFeeTier` table):

| Tier | Membership | Service fee | Minimum fee |
|------|-----------|-------------|-------------|
| FREE | Free      | 8%          | $3          |
| PLUS | Paid      | 5%          | $2          |
| PRO  | Paid      | 3%          | $1.50       |

---

## 2. Current status

| Phase       | Scope                                                | State          |
|-------------|------------------------------------------------------|----------------|
| **Phase 1** | Setup, database, authentication, landing page        | ✅ Complete    |
| Phase 2     | Image upload, processing, AI provider abstraction    | 🟡 AI provider (Gemini) done; upload pipeline not started |
| Phase 3     | Marketplace providers, price comparison, FX engine   | ⬜ Not started |
| Phase 4     | Orders, customer dashboard, admin panel, tracking    | ⬜ Not started |
| Phase 5     | Notifications, email, SEO, deployment, optimisation  | ⬜ Not started |

**What actually works right now:**

- Full Prisma schema for the entire product (36 models, 30 enums) — including
  tables for features that will not be built until Phases 2–4.
- Database seeding of all reference data (currencies, countries, marketplaces,
  warehouses, shipping tariffs, categories, customs rules, fee tiers, settings).
- Authentication: magic-link email sign-in, Google OAuth, GitHub OAuth, with
  database-backed sessions and role-based permissions.
- A complete, production-quality Mongolian landing page (hero, stats, how it
  works, benefits, marketplaces, pricing, testimonials, FAQ, CTA).
- The i18n system, error hierarchy, structured logger, rate limiter, Server
  Action factory, repository layer, and DTO mappers — the foundation everything
  else builds on.
- The AI vision layer (`src/providers/ai/`): the `AIProvider` interface plus a
  working **Google Gemini** implementation, resolved from `AI_PROVIDER`. Returns
  a `ProductIdentity` and per-call token/latency/cost telemetry. The other three
  providers throw `NotImplementedError` rather than falling back.
- Unit tests for permissions, formatting, slug helpers and the Gemini
  provider (Vitest).

**What does NOT exist yet:**

- No image upload pipeline yet (no storage adapter, no compression, no
  `UploadedImage` writes) — so nothing calls the AI layer in the UI yet.
- No marketplace API adapters. `src/providers/marketplaces/` is referenced in
  the architecture but not yet created.
- No price/FX/customs calculation engine.
- No orders, no dashboard, no admin panel.
- No `src/services/` directory yet — business logic layer is planned, not built.
- Only one repository exists (`user.repository.ts`).

**Git state:** branch `master`. Two commits: `23fbca6` (initial Next.js
scaffold) and `abb9d22` (`feat(phase-1): project foundation, database, auth and
landing page`). There is a large set of **staged but uncommitted** changes on
top of that — primarily the i18n system (`src/i18n/`) and the Mongolian
translation of every user-facing string.

---

## 3. Tech stack

**Core**
- Next.js 15.5.22 (App Router, React Server Components, Server Actions)
- React 19.2.8
- TypeScript 5.9.3 — **strict**, plus `noUncheckedIndexedAccess`,
  `noImplicitOverride`, `noFallthroughCasesInSwitch`
- Node.js ≥ 20.11

**Data**
- Prisma 6.19.3 (client + CLI)
- PostgreSQL via **Neon** (pooled PgBouncer URL for the app, direct URL for migrations)

**Auth**
- Auth.js v5 (`next-auth@5.0.0-beta.32`) with `@auth/prisma-adapter`
- Providers: Resend (magic link), Google, GitHub
- **Database session strategy**, not JWT

**UI**
- TailwindCSS 4.3.3 (`@tailwindcss/postcss`, `prettier-plugin-tailwindcss`)
- Radix UI primitives: accordion, avatar, dialog, dropdown-menu, label,
  separator, slot, tabs, tooltip
- lucide-react (icons), framer-motion 12 (animation), next-themes (dark mode),
  sonner (toasts), class-variance-authority + clsx + tailwind-merge

**Forms & validation**
- Zod 4.4.3, React Hook Form 7.83, `@hookform/resolvers`

**Email**
- Resend 6.18.1 + React Email (`@react-email/components`)

**Other**
- `@tanstack/react-query` 5.101 (installed, not yet used)
- `server-only` (poisons server modules if imported client-side)

**Tooling**
- Vitest 4.1.10 + `@vitest/coverage-v8` + Testing Library + jsdom
- ESLint 9.39 (flat config) + `eslint-config-next` + `eslint-config-prettier`
- Prettier 3.9.6
- Husky 9 + lint-staged 17 (pre-commit hook)
- tsx (for running `prisma/seed.ts`)

---

## 4. Architecture

### 4.1 Directory layout

```
src/
├─ app/              Routes only — kept thin. Route groups: (marketing), (auth)
├─ features/         Feature modules: components + logic for one domain
├─ components/       Cross-feature UI — ui/ primitives, layout/, shared/, providers/
├─ actions/          Server Actions (the write path)
├─ services/         Business logic — pure, testable, framework-free  [NOT YET CREATED]
├─ repositories/     Data access + DTO mappers. The ONLY place Prisma is called
├─ lib/              Cross-cutting: env, auth, prisma, logger, errors, rate limiting
├─ providers/        Pluggable external integrations (AI, marketplaces)  [PHASE 2+]
├─ validators/       Zod schemas, shared by client forms and server handlers
├─ emails/           React Email templates
├─ i18n/             Locale config, dictionaries, request-scoped resolution
├─ types/            Shared types, DTOs, module augmentation
├─ constants/        Routes, marketplaces, motion tokens
├─ config/           Site configuration
└─ utils/            Pure helpers (formatting, slugs)
```

### 4.2 The dependency rule

```
app → features → services → repositories → prisma
```

Nothing lower imports something higher. **Services never import React.
Components never import Prisma.** Anything crossing the RSC boundary is a DTO,
never a Prisma row.

### 4.3 Key architectural decisions (and their reasons)

**Authorisation lives next to the data, not in middleware.**
Sessions are database-backed so an admin can revoke access instantly. Validating
one requires Prisma, and Prisma cannot run on the Edge. `src/middleware.ts`
therefore does only cookie-*presence* redirects for UX. Every protected page and
every mutation calls a guard from `src/lib/auth/guards.ts`. That is the real
boundary, and it also covers Server Actions — which middleware never sees.

**Server Actions are built by a factory.**
`defineAction` (in `src/lib/action.ts`) composes validation, authentication,
rate limiting, logging and error mapping in the correct order, so the safe path
is the short one and an action cannot silently omit its authorisation check.

**The interface is Mongolian; English is one file away.**
Every user-facing string lives in `src/i18n/dictionaries/mn.ts`, and the
`Dictionary` type is derived from it (`export type Dictionary = typeof mn`).
Components hold ids and icons, never copy. Adding English means creating `en.ts`
typed as `Dictionary` — every missing key is then a build error, so a
half-translated locale cannot ship.

**`next dev` and `next build` use separate output directories.**
Turbopack (dev) and webpack (build) write incompatible artifacts, and sharing
one `.next` breaks the dev server with a misleading font module-resolution
error. Dev writes to `.next-dev`; production stays at `.next`. See `distDir` in
`next.config.ts`.

**Money is `Decimal`, never `float`.**
Every monetary column is Postgres `numeric`. Prices carry 4 decimal places
(marketplaces quote sub-cent unit prices), FX rates carry 8. Percentages are
stored as fractions (`0.1000` == 10%). `Prisma.Decimal` is not serialisable
across the RSC boundary, so DTO mappers convert at the edge.

**Orders snapshot everything.**
Title, URL, price and the exact FX rate are copied onto the order at submission.
A marketplace changing its listing tomorrow must never alter what a customer
agreed to today.

**Soft deletes go through the repository layer.**
Prisma has no global filter, so `BaseRepository.notDeleted()` applies the
`deletedAt: null` predicate centrally — which is precisely why no caller may
reach for `prisma` directly.

**Marketplace integrations are honest about their status.**
Most marketplaces publish no public product-search API.
`src/constants/marketplaces.ts` records the real state of each one
(`hasOfficialApi`, `adapterStatus`, `integrationNote`). **No fabricated API
clients exist anywhere in this codebase, and none will be added.**

---

## 5. Database schema (`prisma/schema.prisma`)

### 5.1 Global conventions

- **Primary keys:** UUIDv7 (`@default(uuid(7)) @db.Uuid`) — time-ordered, so
  inserts append to the right edge of the B-tree instead of scattering pages.
  Native Postgres `uuid` (16 bytes), not 26-char text.
- **Money:** `Decimal` → Postgres `numeric`. Prices `Decimal(14,4)`, FX rates
  `Decimal(18,8)`, percentages `Decimal(6,4)` stored as fractions.
- **Normalisation for comparison:** every price row also stores `priceUsd`,
  computed at ingest against a pinned FX rate, so "cheapest worldwide" is a
  single indexed sort rather than an N-way conversion at query time.
- **Soft delete:** rows with user-authored or legally-retained content carry
  `deletedAt`.
- **Timestamps:** `createdAt` / `updatedAt` on essentially every model.
- **Audit:** `AuditLog` deliberately has **no** foreign key to `User` — audit
  history must survive the subject of the audit.
- **Generator:** `binaryTargets = ["native", "linux-musl-openssl-3.0.x"]` for
  the Alpine Docker image planned in Phase 5.

### 5.2 Enums (30)

`UserRole` (CUSTOMER, STAFF, ADMIN) · `UserStatus` (ACTIVE, SUSPENDED, BANNED) ·
`MembershipTier` (FREE, PLUS, PRO) · `Locale` (EN, MN) · `AssetProvider`
(UPLOADTHING, VERCEL_BLOB, S3, EXTERNAL) · `ImageAnalysisStatus` · `AiProviderKind`
(OPENAI, GEMINI, ANTHROPIC, AZURE_OPENAI) · `SearchSource` (IMAGE_UPLOAD,
TEXT_QUERY, URL_PASTE) · `SearchStatus` (PENDING, ANALYSING, SEARCHING,
COMPLETED, FAILED) · `ProductCondition` · `MarketplaceSlug` (AMAZON, EBAY,
ALIEXPRESS, TEMU, TAOBAO, TMALL, ALIBABA, ALIBABA_1688, JD, RAKUTEN, SHOPEE,
WALMART, MONGOLIAN_LOCAL, OTHER) · `AdapterStatus` (IMPLEMENTED,
PENDING_INTEGRATION, UNAVAILABLE) · `Availability` · `ShippingMethod`
(AIR_EXPRESS, AIR_STANDARD, SEA_FREIGHT, RAIL_FREIGHT, ROAD_FREIGHT) ·
`OrderStatus` · `PaymentStatus` · `AddressType` · `NotificationChannel` ·
`NotificationType` · `NotificationStatus` · `PriceAlertKind` ·
`PriceAlertStatus` · `DiscountType` · `CouponStatus` · `ProductRelationKind` ·
`TicketStatus` · `TicketPriority` · `ActorType` · `AuditAction` ·
`SettingValueType`

**`OrderStatus` is the operational spine of the business:**
`PENDING → APPROVED → WAITING_PAYMENT → PURCHASED → WAREHOUSE →
INTERNATIONAL_SHIPPING → CUSTOMS_CLEARANCE → DOMESTIC_DELIVERY → COMPLETED`
(with `REJECTED`, `CANCELLED`, `REFUNDED` as terminal branches).

### 5.3 Models (36), grouped

**Identity & access**
- `User` — role, status, membership tier + expiry, locale (default MN),
  preferred currency (default MNT), notification preferences, `lastLoginAt`,
  `lastLoginIpHash` (truncated SHA-256 — **raw IPs are never stored**), soft delete.
- `Account` — Auth.js OAuth link. Column names are snake_case because the
  adapter writes raw provider token fields under those keys.
- `Session` — database-backed session + `userAgent` / `ipHash` for an "active
  sessions" panel.
- `VerificationToken` — magic-link token; shape dictated by Auth.js.

**Reference data** (all seeded)
- `Currency` — code, symbol, ISO 4217 minor-unit count (MNT and JPY are 0).
- `ExchangeRate` — append-only FX history. The price engine pins the rate it
  used onto every quote and order so recalculation months later is reproducible.
- `Country` — `isSourceMarket` (where we buy) / `isDestination` (Mongolia only).
- `Marketplace` — registry driving the provider pattern. Adding a marketplace is
  a row plus an adapter class, never a schema change. Carries `isEnabled`,
  `hasOfficialApi`, `adapterStatus`, handling days, editorial `trustScore`.
- `Warehouse` — consolidation points in each source market.
- `ShippingRate` — weight-banded freight tariff with `volumetricDivisor`
  (dimensional weight, 5000 for air). Resolution order is `priority` DESC, so a
  specific lane can override a catch-all without deleting it.
- `CustomsRule` — duty + VAT by destination and HS-code prefix, with
  `deMinimisValue` and temporal versioning (`effectiveFrom`/`effectiveTo`) so
  historical orders reprice correctly.
- `ServiceFeeTier` — our commission, banded by order value and membership tier.
  **This table is the entire pricing lever.**

**Catalogue**
- `Brand`, `Category` (self-referencing tree, carries a default `hsCodePrefix`
  so customs can be estimated before a human classifies the item).
- `Product` — canonical product identity resolved by the AI layer, deduplicated
  across searches. Holds AI-extracted `specifications` (JSON), `gtin`, `hsCode`,
  `aiConfidence`, keywords, gallery, and shipping estimator inputs (weight,
  dimensions).
- `ProductVariant` — colour/capacity/size options with a USD price delta.
- `ProductRelation` — directed typed edge (SIMILAR, RELATED, ALTERNATIVE,
  CHEAPER_ALTERNATIVE) with a 0–1 score.

**Uploads & search**
- `UploadedImage` — `userId` is nullable (visitors may search before signing up)
  with an `anonymousKey` cookie value so the upload can be claimed by the account
  created moments later. Stores `checksumSha256` to deduplicate re-uploads and
  reuse a paid AI call.
- `SearchQuery` — one row per AI search. Doubles as search history **and as the
  cost ledger for AI spend** (`aiProvider`, `aiModel`, `aiLatencyMs`,
  `aiTokensIn`, `aiTokensOut`, `aiCostUsd`) — this is what makes unit economics
  observable. `resultsSnapshot` is an immutable copy of the comparison as the
  user saw it.
- `MarketplaceResult` — a live offer from one marketplace, with `expiresAt` as a
  cache TTL. Keeps the `raw` provider payload for adapter debugging.
- `PriceSnapshot` — time series behind the product price chart.

**Orders**
- `Address` — Mongolian addressing: `region` (aimag/capital), `district`
  (düüreg/soum), `subdistrict` (khoroo/bag), plus lat/long.
- `Order` — the order *request*. Every monetary column is a snapshot taken at
  submission, including `fxRateSnapshot`: `itemsSubtotal`,
  `internationalShipping`, `domesticShipping`, `customsDuty`, `importVat`,
  `serviceFee`, `discountAmount`, `totalAmount`. Human-quotable `orderNumber`
  (e.g. `ASF-2026-000123`). `internalNote` is staff-only and never returned by
  customer-facing DTO mappers.
- `OrderItem` — snapshots title/URL/thumbnail/price. The listing may vanish; the
  order must not.
- `TrackingEvent` — append-only order timeline. `isCustomerVisible` lets ops
  record internal notes on the same timeline without leaking them.

**Engagement**
- `Wishlist` / `WishlistItem` (with `targetPriceUsd`), `PriceAlert`
  (PRICE_DROP / RESTOCK), `Notification` (IN_APP / EMAIL / PUSH / SMS with
  delivery forensics).

**Promotions**
- `Coupon` — `serviceFeeOnly` defaults to **true**: the discount applies to our
  service fee only, never to goods, shipping or taxes — the only levers we
  actually control.
- `CouponRedemption`.

**Support**
- `SupportTicket`, `SupportMessage` (with `isInternal` excluded by the
  customer-facing mapper).

**Platform**
- `AuditLog` — append-only, no FK to User, sensitive keys redacted before write,
  `requestId` correlates every log line and audit row from one request.
- `Setting` — runtime-editable config (fee defaults, feature flags, banners).
  `isPublic` rows may be sent to the browser; everything else is server-only.
- `DailyMetric` — nightly rollup so dashboards read one row per day instead of
  aggregating millions of events.

---

## 6. Authentication & authorisation

### 6.1 Session strategy: database, not JWT

A JWT cannot be revoked. This platform lets staff spend real money on a
customer's behalf, so "suspend this account, right now" has to be true the
moment the button is pressed — not up to 30 days later when the token expires.
The cost is one indexed lookup per request against a pooled Neon connection.

`maxAge` 30 days, `updateAge` 24 hours (sliding expiry — the row is only
rewritten once a day, so an active user stays signed in without a database write
on every request).

### 6.2 Provider setup (`src/lib/auth/config.ts`)

- Google and GitHub buttons appear **only when their client id and secret are
  both present**, so the sign-in page never offers a provider that cannot work.
- Google is marked `allowDangerousEmailAccountLinking: true` because it verifies
  addresses for us. GitHub deliberately is **not** — its email can be unverified.
- Email (Resend) sign-in stays available with **no credentials at all**: without
  `RESEND_API_KEY` the mailer logs the magic link to the terminal. A new engineer
  can complete a full sign-in flow with zero secrets.
- Magic link TTL: 10 minutes.

**The `signIn` callback is the gate.** It runs before a session is issued and
refuses suspended, banned or soft-deleted accounts — that is what makes instant
revocation real.

**The `session` callback** projects `id`, `role`, `status`, `membershipTier`,
`isEmailVerified` and `locale` onto the session, so callers never have to fetch
the user again just to learn their role. (Types come from
`src/types/next-auth.d.ts` module augmentation.)

### 6.3 Permissions (`src/lib/auth/permissions.ts`)

Code asks *"may this actor do X?"*, never *"is this actor an admin?"* — because
a `role === ADMIN` check scattered across forty files has to be found and
re-reasoned the first time a fourth role appears.

Permissions are string constants (`order:create`, `order:approve`,
`user:assign-role`, `audit:view`, …) mapped per role. Roles are hierarchical
here **only because the business genuinely is**: `ADMIN ⊃ STAFF ⊃ CUSTOMER`.

- CUSTOMER: create/view/cancel own orders, create searches, manage wishlist.
- STAFF: + view any order, approve, reject, purchase, update status, manage
  tickets, view users, view analytics.
- ADMIN: + refund, manage users, assign roles, manage coupons/marketplaces/
  settings, view audit log.

### 6.4 Guards (`src/lib/auth/guards.ts`)

Two deliberately distinct families:

- **`require*`** — for Server Components. Redirects an anonymous visitor to
  sign-in (better UX than a 403) and throws for a signed-in user lacking
  permission. `requireUser`, `requireRole`, `requireStaff`, `requireAdmin`,
  `requirePermission`.
- **`assert*`** — for Server Actions and route handlers. Always throws, because
  redirecting from a `fetch` produces an incomprehensible client error.
  `assertUser`, `assertPermission`, `assertOwnership`.

`getCurrentUser` is wrapped in React `cache()` — a page whose layout, header and
three children each need the session would otherwise issue four identical
lookups.

`assertOwnership` lets staff bypass the owner check (they must be able to act on
any order) — exactly the kind of rule that has to live in one function rather
than being re-derived at each call site.

### 6.5 Middleware (`src/middleware.ts`) — what it is NOT

It is **not** the authorisation boundary. It performs a cookie *presence* check
to redirect anonymous visitors before a protected page renders — a UX
optimisation. It cannot validate the session (that needs Prisma, which cannot
run on the Edge), it does not run for Server Actions, and a forged cookie value
passes it trivially.

What it does: redirect anonymous visitors away from `/dashboard` and `/admin`
(preserving `callbackUrl`), redirect signed-in users away from `/sign-in`, and
stamp `x-request-id` + `x-pathname` on every request so a browser error can be
traced to the exact server log line.

---

## 7. The Server Action factory (`src/lib/action.ts`)

Every action needs the same five things: input validation, an authentication
check, a rate limit, structured logging, and error mapping that does not leak
internals. Written by hand at each call site, one eventually gets forgotten —
and the one that gets forgotten is usually the authorisation check.

```ts
export const submitOrder = defineAction({
  name: "order.submit",                    // stable id for logs + rate-limit keys
  input: submitOrderSchema,                // Zod schema
  auth: "user",                            // "public" | "user" | PermissionValue
  rateLimit: RateLimitPolicy.ORDER_SUBMIT,
  handler: async ({ input, ctx }) => orderService.submit(input, ctx.user),
});
```

**Guaranteed execution order inside the wrapper:**

1. **Auth** — before anything else touches input.
2. **Rate limit** — keyed by user id when known, hashed IP otherwise, so an
   anonymous flood cannot exhaust an authenticated customer's budget.
3. **Validation** — never trust the client. *A Server Action is a public HTTP
   endpoint that happens to have a nice calling convention.*
4. **Handler** — receives `{ input, ctx }` where `ctx` is
   `{ user, requestId, ipHash, logger }`.
5. **Logging + error mapping** — operational failures log at `warn`, genuine
   defects log at `error` with a stack trace.

`redirect()` and `notFound()` throw to signal control flow; the factory detects
their `digest` (`NEXT_REDIRECT`, `NEXT_NOT_FOUND`) and **re-throws them
untouched** before any error mapping. Catching them would turn a successful
redirect into a spurious "something went wrong".

**Return contract** (`src/types/action.ts`): every action resolves with a
discriminated union rather than rejecting, because a thrown error crosses the
RSC boundary as an opaque digest-only message in production:

```ts
type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: { code: ErrorCodeValue; message: string; fieldErrors?: FieldErrors } };
```

Zod issues are converted into the exact shape React Hook Form's `setError`
expects.

---

## 8. Cross-cutting infrastructure (`src/lib/`)

**`env.ts` — fail fast at boot.** The full server environment is validated once
at module load with Zod. A missing `AUTH_SECRET` or malformed `DATABASE_URL` is
a deployment defect, not a runtime condition: the container refuses to start,
the deploy is rolled back, nobody is paged. `SKIP_ENV_VALIDATION=true` is an
explicit escape hatch for Docker builds and CI type-checking only. Production
additionally requires `AUTH_SECRET` ≥ 32 chars.

It also exports **capability flags** derived from which credentials are actually
present — `features.googleAuth`, `features.githubAuth`, `features.emailAuth`,
`features.uploads`, `features.distributedRateLimit`, `features.payments`. The UI
reads these instead of testing env vars, so a provider can be enabled or
disabled entirely through configuration.

**`errors.ts` — typed error hierarchy.** `AppError` base with subclasses
`ValidationError` (422), `UnauthorizedError` (401), `ForbiddenError` (403),
`NotFoundError` (404), `ConflictError` (409), `RateLimitError` (429),
`ExternalServiceError` (502), `NotImplementedError` (501). Two properties matter
more than the class names:
- `code` — stable, machine-readable. The UI switches on this, never on a message,
  so copy can be rewritten or translated without breaking behaviour.
- `isOperational` — expected business condition vs. genuine bug. Operational
  errors are safe to show a user; everything else is logged with a stack trace
  and reported generically, because internal detail is an information leak.

Default messages are read from the Mongolian dictionary, so no user-visible
English is stranded in the error layer.

**`logger.ts` — dependency-free structured logger.** Pino and Winston both pull
native or Node-only code that complicates the Edge runtime. What is actually
needed — levels, JSON output, request-scoped children — is ~30 lines. Production
emits one JSON object per line (parsed natively by Vercel/Datadog/Loki);
development emits a readable single line. **Sensitive keys are redacted**
(`password`, `secret`, `token`, `apikey`, `authorization`, `cookie`,
`sessiontoken`, `creditcard`, `cvv` — matched case-insensitively as substrings,
recursively through nested objects).

**`rate-limit.ts` — two implementations behind one interface.**
`InMemoryRateLimiter` (dev only — useless on serverless, where each instance
keeps its own counter) and `UpstashRateLimiter` (fixed window via `INCR` +
`EXPIRE` in a single pipelined REST round trip; works from any runtime including
Edge). Upstash **fails open** on outage — a Redis failure must not take down
sign-in — but logs loudly.

Named policies, centralised so limits are reviewed as a set:
`AUTH_SIGN_IN` 10/15min · `AUTH_EMAIL` 5/hour · `IMAGE_UPLOAD` 20/hour ·
`AI_ANALYSIS` 30/hour · `SEARCH` 60/hour · `ORDER_SUBMIT` 10/hour ·
`MUTATION` 60/min.

**`prisma.ts` — singleton.** Global cache prevents hot reload opening a fresh
connection pool on every save (Neon would start rejecting connections within a
minute). Dev logs every query at debug level to surface N+1 problems while they
are still cheap to fix.

**`crypto.ts`** — `hashIp` (truncated SHA-256; raw IPs never stored),
`newRequestId`.

**`seo.ts`** — `buildMetadata`, `organizationJsonLd`, `websiteJsonLd`,
`faqJsonLd`, `jsonLdScript`. FAQ structured data is generated from the same
dictionary the page renders, so a rich result can never advertise an answer the
page does not contain. `jsonLdScript` escapes `<` because a `</script>` sequence
inside a JSON string would terminate the tag early — a genuine XSS vector.

**`email/client.ts`** — Resend transport. Without a key in development it logs
the message; in production a missing key is a hard failure, because silently
dropping an order confirmation is worse than erroring loudly.

---

## 9. Repositories & DTOs

**`BaseRepository`** is deliberately thin. The textbook generic
`Repository<T>` erases exactly what makes Prisma worth using — the per-model
`select`/`include` types that make an invalid query a compile error — and buys
portability we will never exercise. So the base owns only what must not be
re-implemented per entity:

1. `notDeleted()` — the soft-delete predicate. **This is the reason every read
   goes through a repository.**
2. `toSkipTake()` — pagination normalisation, so a hostile `pageSize=100000`
   cannot turn into a table scan.
3. `transaction()` — so services can compose repositories atomically (an
   approval that succeeds without its audit row is a compliance defect).

**`UserRepository`** — the one repository that exists. Methods returning a raw
`User` are named `...Row` to mark them server-internal; anything crossing the
RSC boundary returns a DTO. `softDelete` runs in a transaction: it anonymises
the row (`deleted+{id}@deleted.invalid`, nulls name/phone/image, disables all
notifications) while retaining it — orders reference it and Mongolian tax law
requires transaction records to survive account closure — and **hard-deletes
sessions and accounts in the same transaction**, because a soft-deleted user
holding a live session could still act.

**DTOs** (`src/types/dto/`): Prisma models are database rows, not API responses.
Returning a row straight to a client component ships every column ever added to
that table. A DTO is an explicit allow-list — `UserDto`, `UserPreferencesDto`,
`AdminUserDto` (adds `lastLoginAt`, `orderCount`, `deletedAt`), `UserSummaryDto`.

---

## 10. Internationalisation (`src/i18n/`)

- `config.ts` — `LOCALES = ["mn", "en"]`, `DEFAULT_LOCALE = "mn"`,
  `SUPPORTED_LOCALES = ["mn"]` (only locales with a complete dictionary),
  BCP 47 tags, OpenGraph locales, Prisma-enum ↔ app-locale mappers,
  `resolveLocale` (degrades to default rather than throwing).
- `dictionaries/mn.ts` — **470 lines, every user-facing string in the product**,
  organised as: `meta`, `common`, `nav`, `header`, `userMenu`, `hero`, `preview`,
  `howItWorks`, `benefits`, `stats`, `marketplaces`, `pricing`, `testimonials`,
  `faq`, `cta`, `footer`, `auth`, `notFound`, `errorPage`, `email`, `validation`,
  `errors`. Exports `export type Dictionary = typeof mn` — the canonical shape.
- `index.ts` — `getDictionary(locale)` and `interpolate(template, values)`.
  Safe to import from both Server and Client Components.
- `server.ts` — `getLocale()`, `getRequestDictionary()`, `getLocaleTag()`, all
  wrapped in `cache()`.

**Design notes worth preserving:**

- Sentences are stored **whole and interpolated**, never concatenated from
  fragments: Mongolian places its verb last and attaches case endings to nouns,
  so an English-shaped `"We sent a link to " + email` cannot be translated
  correctly by any translator. `interpolate` fills `{placeholder}` tokens and
  leaves unmatched ones verbatim, so a mistake is obvious in review instead of
  printing "undefined" to a customer.
- Locale resolution reads **only** the signed-in user's stored preference, then
  falls back. There is deliberately **no `Accept-Language` sniffing** — a
  Mongolian customer on a phone shipped with English system settings would be
  served English despite the product being built for them, and reading a header
  would also make otherwise-static pages dynamic.
- There is intentionally **no locale segment in the URL** yet — that is a routing
  decision with real SEO consequences and belongs in the same phase as the rest
  of the SEO work.

---

## 11. Routes and pages

**Route constants** live in `src/constants/routes.ts` — every internal path in
one place, plus `isProtectedPath` / `isStaffPath` / `isAuthPath` helpers that
the middleware matchers use, so they cannot drift out of sync.

Defined routes (many not yet implemented as pages): `/`, `/search`,
`/products/[slug]`, `/sign-in`, `/verify-request`, `/auth-error`, `/dashboard`
(+ `/orders`, `/orders/[orderNumber]`, `/history`, `/wishlist`,
`/notifications`, `/addresses`, `/profile`, `/settings`), `/admin`
(+ `/orders`, `/users`, `/analytics`, `/settings`), `/legal/terms`,
`/legal/privacy`.

**Pages that actually exist:**

```
src/app/
├─ layout.tsx                        Root: fonts, theme, JSON-LD, skip link, Toaster
├─ error.tsx                         Global error boundary
├─ not-found.tsx                     404
├─ opengraph-image.tsx               Dynamic OG image
├─ robots.ts, sitemap.ts             SEO
├─ globals.css                       Tailwind 4 + design tokens
├─ (marketing)/
│  ├─ layout.tsx                     Header + footer shell, resolves session
│  ├─ loading.tsx
│  └─ page.tsx                       Landing page
├─ (auth)/
│  ├─ layout.tsx
│  ├─ sign-in/page.tsx
│  ├─ verify-request/page.tsx
│  └─ auth-error/page.tsx
└─ api/auth/[...nextauth]/route.ts   Auth.js handler
```

**Root layout notes:** Geist + Geist Mono with the **`cyrillic` subset** (without
it every Mongolian character falls back to a system font, discarding the entire
typographic design) and `display: "swap"`. `<html lang>` reflects the rendered
language because screen readers pick pronunciation rules from it.
`maximumScale: 5` — pinch-to-zoom is an accessibility requirement, never
disabled. Organization + WebSite JSON-LD injected in `<head>`.

**Landing page composition** — `Hero`, `Stats`, `HowItWorks`, `Benefits`,
`MarketplacesSection`, `PricingSection`, `Testimonials`, `Faq`, `CtaSection`,
plus FAQ JSON-LD. Each section receives **only the dictionary slice it renders**
— props to a client component are serialised into the RSC payload, so passing
the whole dictionary would ship every string on the site (including admin and
email copy) to every visitor's browser.

The marketing route is server-rendered on demand because the layout reads the
session to personalise the header. That is a conscious trade (a header showing
the wrong state to a signed-in visitor is worse than a served render); Partial
Prerendering is the proper fix and is on the Phase 5 list.

**Landing page content structure** (`src/features/marketing/content.ts`) holds
ids, icons and figures — **no copy**. Stats are derived from configuration
wherever possible so they stay true as the product changes; `verified: false`
marks the one asserted value ("24ц" review time) that must be backed by a real
measurement before launch.

---

## 12. Components

```
src/components/
├─ ui/          accordion, avatar, badge, button, card, dropdown-menu,
│               input, label, separator, skeleton, sonner   (Radix + CVA)
├─ layout/      site-header, site-footer, user-menu
├─ shared/      container, logo, reveal (framer-motion), section-heading, theme-toggle
└─ providers/   theme-provider (next-themes)

src/features/
├─ auth/components/        sign-in-form, provider-icons
└─ marketing/components/   hero, hero-price-preview, stats, how-it-works,
                           benefits, marketplaces-section, pricing-section,
                           testimonials, faq, cta-section
```

The sign-in form validates against `emailSignInSchema` — **the same schema the
Server Action enforces**. The client copy exists purely for instant feedback;
the server never trusts it.

---

## 13. Validation (`src/validators/`)

Schemas are imported by **both** the client form and the Server Action. One
definition means client and server can never disagree about what is valid — the
class of bug where a form accepts input the backend then rejects.

`emailSignInSchema` normalises the address (trim + lowercase) and constrains
`callbackUrl` to a site-relative path: accepting an absolute URL is a textbook
**open redirect**, letting an attacker send `?callbackUrl=https://evil.example`
in a phishing email that genuinely originates from our domain. `safeCallbackUrl`
enforces the same rule for the middleware redirect.

---

## 14. Utilities (`src/utils/`)

`format.ts` — locale-aware presentation formatting via `Intl`, defaulting to
`mn-MN`. **These helpers never do arithmetic** — money maths belongs in the
price engine, on `Decimal` values, where floating point cannot round a
customer's total to the wrong tögrög. Includes `formatCurrency` (with a
zero-decimal table for MNT/JPY/KRW and a compact-notation special case so
₮1,500,000 doesn't round to "₮2 сая"), `formatNumber`, `formatCompactNumber`,
`formatPercent`, `formatDate`, `formatDateTime`, `formatRelativeTime`,
`formatDayRange` (unit word supplied by the caller from the dictionary — a
utility must not contain translatable copy), `formatFileSize`, `truncate` (word
boundary), `initialsOf`.

`slug.ts` — slug generation.

---

## 15. Configuration files

**`next.config.ts`**
- `reactStrictMode: true`, `poweredByHeader: false`
- `distDir`: `.next-dev` in development, `.next` in production (see §4.3)
- `output: "standalone"` when `DOCKER_BUILD=true`
- `images.remotePatterns` — every host allow-listed explicitly (`**.ufs.sh`,
  `utfs.io`, `*.public.blob.vercel-storage.com`, `lh3.googleusercontent.com`,
  `avatars.githubusercontent.com`); a wildcard here is an open image proxy.
  Formats: AVIF, WebP.
- `serverActions.bodySizeLimit: "8mb"` — matches the Phase 2 client-side image
  compression ceiling.
- **Security headers on every response:** `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy`, HSTS (2 years, preload), and a CSP with
  `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`.
  **Known compromise:** `script-src` still carries `'unsafe-inline'` and
  `'unsafe-eval'` because a nonce-based CSP requires minting a nonce per request
  in middleware, which opts every route out of static rendering. Deferred to
  Phase 5, where the dynamic dashboard can adopt nonces with no penalty.

**`tsconfig.json`** — `strict: true` plus `noUncheckedIndexedAccess`,
`noImplicitOverride`, `noFallthroughCasesInSwitch`,
`forceConsistentCasingInFileNames`. Path alias `@/* → ./src/*`. Deliberately
stricter than `create-next-app`: each flag catches a class of runtime bug at
compile time and is far cheaper to adopt on day one than to retrofit.

**`vitest.config.ts` / `vitest.setup.ts`** — jsdom, Testing Library,
`@vitest/coverage-v8`.

**ESLint 9 flat config** + Prettier 3 with `prettier-plugin-tailwindcss`.

**Husky pre-commit → lint-staged:**
- `*.{ts,tsx}` → `eslint --fix --max-warnings=0` then `prettier --write`
- `*.{json,css,md,mjs}` → `prettier --write`
- `prisma/schema.prisma` → `prisma format`

---

## 16. Scripts

| Command                  | Purpose                                              |
|--------------------------|------------------------------------------------------|
| `npm run dev`            | Development server (Turbopack)                       |
| `npm run build`          | `prisma generate && next build`                      |
| `npm start`              | Production server                                    |
| `npm run validate`       | Typecheck + lint + format check — run before pushing |
| `npm run typecheck`      | `tsc --noEmit`                                       |
| `npm run lint`           | `eslint . --max-warnings=0`                          |
| `npm test`               | Vitest (single run)                                  |
| `npm run test:watch`     | Vitest watch mode                                    |
| `npm run test:coverage`  | Coverage report                                      |
| `npm run db:push`        | Sync schema to database (development)                |
| `npm run db:migrate`     | Create a migration (production workflow)             |
| `npm run db:migrate:deploy` | Apply migrations (CI/production)                  |
| `npm run db:seed`        | Seed reference data — idempotent, safe to re-run     |
| `npm run db:studio`      | Prisma Studio                                        |
| `npm run db:reset`       | Reset the database                                   |

---

## 17. Environment variables

**Required to boot:** `DATABASE_URL`, `AUTH_SECRET` (≥16 chars, ≥32 in production).

**Everything else degrades into a feature flag.** Full list:

```
NODE_ENV, NEXT_PUBLIC_APP_URL
DATABASE_URL, DATABASE_URL_UNPOOLED
AUTH_SECRET, AUTH_TRUST_HOST
AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET
AUTH_GITHUB_ID, AUTH_GITHUB_SECRET
RESEND_API_KEY, EMAIL_FROM, ADMIN_NOTIFICATION_EMAIL
SEED_ADMIN_EMAIL
AI_PROVIDER (openai|gemini|anthropic|azure-openai)
OPENAI_API_KEY, OPENAI_VISION_MODEL
GEMINI_API_KEY, GEMINI_VISION_MODEL
ANTHROPIC_API_KEY, ANTHROPIC_VISION_MODEL
AZURE_OPENAI_API_KEY, AZURE_OPENAI_ENDPOINT, AZURE_OPENAI_DEPLOYMENT
UPLOADTHING_TOKEN, BLOB_READ_WRITE_TOKEN
FX_BASE_CURRENCY (USD), FX_SETTLEMENT_CURRENCY (MNT), EXCHANGE_RATE_API_KEY
UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN
STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY
LOG_LEVEL (debug|info|warn|error)
SKIP_ENV_VALIDATION  (build escape hatch only — never on a running server)
```

`SEED_ADMIN_EMAIL` creates an ADMIN account **shell** only. There is no
password: the user signs in with the magic link or an OAuth provider for that
address and the adapter links the identity on first sign-in. Seeding credentials
would put a long-lived shared secret into an environment variable.

---

## 18. Seeding (`prisma/seed.ts`)

Seeds **reference data only** — the currencies, countries, marketplaces,
tariffs and fee tiers that the price, shipping and customs engines read on every
request. Without these rows the application is not merely empty, it is
non-functional, which is why this runs in **every** environment including
production (`prisma migrate deploy && prisma db seed`).

Every write is an idempotent `upsert` keyed on a natural unique column. Where a
row carries operator-editable values (a fee percentage, a trust score), the
update branch **deliberately leaves them alone** — a redeploy must not silently
revert a change an administrator made in the admin panel.

Seeded content:
- **8 currencies:** MNT (0 decimals), USD, CNY, JPY (0), KRW (0), EUR, GBP, SGD.
- **8 countries:** MN (destination + source), US, CN, JP, KR, DE, GB, SG.
- **7 placeholder FX rates** (USD base; `source: "seed-placeholder"` so the first
  real fetch supersedes them immediately). e.g. USD→MNT 3450.
- **12 marketplaces** from `src/constants/marketplaces.ts`.
- **4 warehouses:** US-PDX (Portland), CN-CAN (Guangzhou), JP-NRT (Narita),
  KR-ICN (Incheon).
- **22 shipping tariff rows** — weight-banded USD rates from each origin into
  Mongolia. Bands are contiguous and non-overlapping so exactly one row matches
  any weight. China gets the full method spread (air express, air standard, rail,
  road); the US adds sea freight.
- **13 categories** with HS-code prefixes (electronics `85`, computers `8471`,
  fashion `61`, footwear `64`, beauty `33`, home `94`, sports `95`, toys `9503`,
  auto-parts `87`, tools `82`, baby `9503`, health `30`, other).
- **Mongolian customs default:** 5% duty + 10% VAT, temporally versioned from
  2026-01-01. **⚠️ Must be verified against the current customs tariff before
  launch**, with HS-specific overrides for excise and exempt goods.
- **3 service fee tiers** (8% / 5% / 3%, min fee $3 / $2 / $1.50).
- **7 platform settings:** settlement currency, base currency, FX margin (0.02),
  auto-approval limit (0 = disabled), accepting-requests master switch, free
  daily AI searches (10), target support response (24h).
- **Admin user** if `SEED_ADMIN_EMAIL` is set.

---

## 19. Marketplace integration reality (important)

`src/constants/marketplaces.ts` is the honest record of what is and is not
possible. **Do not write code that assumes these APIs exist.**

| Marketplace | Country | Official public search API? | Note |
|---|---|---|---|
| Amazon | US | Yes | PA-API v5 needs an approved Associates account with qualifying sales |
| eBay | US | Yes | Browse API is publicly documented; needs a developer key |
| AliExpress | CN | Yes | Open Platform affiliate API; approval per region |
| Rakuten | JP | Yes | Ichiba Item Search API — free app id, genuinely available |
| Walmart | US | Yes | Affiliate API for approved partners |
| Alibaba | CN | No | Requires a supplier-side partnership |
| 1688 | CN | No | Restricted to registered Chinese business entities |
| Taobao | CN | No | Requires a Chinese business licence |
| Temu | CN | No | No public API at all |
| JD.com | CN | No | JD Union affiliate programme; approval required |
| Shopee | SG | No | Open Platform is seller-facing, not search-facing |
| Local stores | MN | No | Mongolian retailers have no APIs; comparison is staff-curated |

**Every one is currently `PENDING_INTEGRATION`.** Zero adapters are implemented.
`NotImplementedError` exists specifically so an unwired adapter fails honestly
rather than returning fabricated data.

Source markets for the shipping estimator: US, CN, JP, KR, DE, GB, SG.
Destination: MN only.

---

## 20. Testing

Vitest with jsdom and Testing Library. Existing tests:

- `src/lib/auth/permissions.test.ts` — role/permission matrix
- `src/utils/format.test.ts` — currency, number, date, relative time formatting
- `src/utils/slug.test.ts` — slug generation

Coverage is thin — this is foundation-phase code. Services (Phase 2+) are
designed to be framework-free specifically so they are unit-testable without a
React or Next.js harness.

---

## 21. Known gaps — must be resolved before production

From the README checklist:

- [ ] Replace the placeholder testimonials in `src/features/marketing/content.ts`
      with real, attributable customer quotes (the file marks them clearly).
- [ ] **Verify the Mongolian customs duty and VAT rates** seeded in
      `prisma/seed.ts` against the current customs tariff, and add HS-specific
      overrides for excise and exempt goods.
- [ ] Replace placeholder shipping tariffs with contracted carrier rates.
- [ ] Configure `UPSTASH_REDIS_REST_URL` / `_TOKEN` — the in-memory rate limiter
      is per-instance and provides **no real protection** on serverless.
- [ ] Set a real `EMAIL_FROM` on a domain verified in Resend.
- [ ] Tighten `script-src` in the CSP (remove `unsafe-inline` / `unsafe-eval`).
- [ ] Replace the seeded placeholder FX rates by scheduling the exchange-rate job.

Additional placeholders in the code: `siteConfig.supportEmail` is
`support@example.com`, and `siteConfig.links` point at bare facebook.com /
instagram.com.

---

## 22. Roadmap — what each remaining phase must build

**Phase 2 — Image upload & AI**
- Upload pipeline (UploadThing or Vercel Blob, chosen via `AssetProvider`),
  client-side compression to the 8 MB ceiling, SHA-256 checksum deduplication so
  a re-upload reuses a paid AI call.
- `src/providers/ai/` — an `AIProvider` interface with OpenAI / Gemini /
  Anthropic / Azure implementations, resolved by the `AI_PROVIDER` env var.
- Vision call that returns a product identity, filling `Product` (brand,
  category, model, specs, GTIN, HS code, dimensions, confidence).
- Write `SearchQuery` rows including the token/latency/cost telemetry that makes
  unit economics observable, and enforce the AI spend ceiling.
- Anonymous upload claiming via `anonymousKey`.

**Phase 3 — Marketplaces, price comparison, FX**
- `src/providers/marketplaces/` — one adapter per marketplace, honouring the
  `AdapterStatus` in the registry. Start with the ones that genuinely have public
  APIs (eBay, Rakuten).
- FX ingestion job writing `ExchangeRate` rows; normalise every result to
  `priceUsd` at ingest.
- The landed-cost engine: product + international shipping (weight-banded, with
  volumetric weight) + customs duty + import VAT + service fee, all on `Decimal`,
  resolved against `ShippingRate`, `CustomsRule` and `ServiceFeeTier`.
- `MarketplaceResult` caching with `expiresAt`, and `PriceSnapshot` history.

**Phase 4 — Orders, dashboards, admin**
- Order submission that snapshots title/URL/price/FX rate.
- Customer dashboard: orders, history, wishlist, addresses, profile, settings.
- Admin panel: order queue with approve/reject/purchase, user management,
  analytics from `DailyMetric`, settings editor, audit log viewer.
- `TrackingEvent` timeline with customer-visible / internal split.

**Phase 5 — Notifications, SEO, deployment**
- Notification fan-out across IN_APP / EMAIL / PUSH / SMS.
- React Email templates for every `NotificationType`.
- Partial Prerendering for the marketing route; nonce-based CSP for the
  dashboard.
- Docker image (`output: "standalone"`, the `linux-musl` Prisma binary target is
  already configured), scheduled jobs (FX refresh, price refresh, daily metric
  rollup).
- English dictionary (`src/i18n/dictionaries/en.ts`) and the URL-locale routing
  decision.

---

## 23. Conventions to follow when writing new code

1. **Never call Prisma outside `src/repositories/`.** Soft-delete filtering
   depends on it.
2. **Never return a Prisma model across the RSC boundary.** Map to a DTO.
3. **Every Server Action goes through `defineAction`.** Never hand-roll the
   auth/validation/rate-limit sequence.
4. **Never put a user-facing string in a component.** It goes in
   `src/i18n/dictionaries/mn.ts`; the component holds an id.
5. **Never build a sentence by concatenation.** Store it whole and use
   `interpolate`.
6. **Money is `Decimal`.** Formatting helpers never do arithmetic.
7. **Authorisation is a guard call next to the data**, never a middleware check.
8. **Ask "may this actor do X?"**, never "is this actor an admin?".
9. **Never store a raw IP address.** Use `hashIp`.
10. **Never invent a marketplace API.** If it isn't wired, throw
    `NotImplementedError` and leave `adapterStatus: PENDING_INTEGRATION`.
11. **Error codes are stable and machine-readable**; the UI switches on `code`,
    never on a message.
12. **Run `npm run validate` before pushing** (typecheck + lint + format).

---

## 24. Licence

Proprietary. All rights reserved.
