# AI Shopping Finder

**Upload a photo. Find the cheapest price worldwide. Order directly to Mongolia.**

A global shopping assistant. A customer uploads a product photo, AI identifies the exact
product, the platform compares prices across worldwide marketplaces and shows the **true
landed cost in Mongolia** — product, shipping, customs duty, VAT and service fee. If the
customer approves, we purchase the item overseas on their behalf, import it, and deliver it.

> This is **not** an ecommerce store and **not** a marketplace. We hold no inventory and sell
> nothing of our own. Revenue comes from the service fee, shipping, customs handling and
> premium membership.

---

## Status

| Phase       | Scope                                                | State          |
| ----------- | ---------------------------------------------------- | -------------- |
| **Phase 1** | Setup, database, authentication, landing page        | ✅ Complete    |
| Phase 2     | Image upload, processing, AI provider abstraction    | ⬜ Not started |
| Phase 3     | Marketplace providers, price comparison, FX engine   | ⬜ Not started |
| Phase 4     | Orders, customer dashboard, admin panel, tracking    | ⬜ Not started |
| Phase 5     | Notifications, email, SEO, deployment, optimisation  | ⬜ Not started |

---

## Tech stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · TailwindCSS 4 · Radix primitives ·
Prisma 6 · Neon PostgreSQL · Auth.js v5 · Zod 4 · React Hook Form · Framer Motion · Resend ·
React Email · Vitest

---

## Getting started

**Prerequisites:** Node.js ≥ 20.11, npm, and a Neon PostgreSQL database (the free tier is
sufficient).

```bash
# 1. Install dependencies
npm install

# 2. Configure the environment
cp .env.example .env
#    Required to boot: DATABASE_URL, AUTH_SECRET
#    Generate a secret with: npx auth secret

# 3. Create the schema and seed reference data
npm run db:push
npm run db:seed

# 4. Start developing
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The app **fails fast on boot** if the environment is invalid — see `src/lib/env.ts`. That is
deliberate: a missing `AUTH_SECRET` should stop a deploy, not surface as a broken session
three hours later.

### Authentication in development

Email sign-in works with **no credentials at all**: without `RESEND_API_KEY` the mailer logs
the magic link to your terminal instead of sending it. Google and GitHub buttons appear only
when their client id and secret are both present, so the sign-in page never offers a provider
that cannot work.

---

## Scripts

| Command                  | Purpose                                              |
| ------------------------ | ---------------------------------------------------- |
| `npm run dev`            | Development server (Turbopack)                       |
| `npm run build`          | Production build                                     |
| `npm run validate`       | Typecheck + lint + format check — run before pushing |
| `npm test`               | Unit tests (Vitest)                                  |
| `npm run test:coverage`  | Coverage report                                      |
| `npm run db:push`        | Sync schema to the database (development)            |
| `npm run db:migrate`     | Create a migration (production workflow)             |
| `npm run db:seed`        | Seed reference data — idempotent, safe to re-run     |
| `npm run db:studio`      | Prisma Studio                                        |

---

## Architecture

```
src/
├─ app/              Routes only — thin. Route groups: (marketing), (auth)
├─ features/         Feature modules: components + logic for one domain
├─ components/       Cross-feature UI — ui/ primitives, layout/, shared/, providers/
├─ actions/          Server Actions (the write path)
├─ services/         Business logic — pure, testable, framework-free
├─ repositories/     Data access + DTO mappers. The ONLY place Prisma is called
├─ lib/              Cross-cutting: env, auth, prisma, logger, errors, rate limiting
├─ providers/        Pluggable external integrations (AI, marketplaces) — Phase 2+
├─ validators/       Zod schemas, shared by client forms and server handlers
├─ emails/           React Email templates
├─ types/            Shared types, DTOs, module augmentation
├─ constants/        Routes, marketplaces, motion tokens
├─ config/           Site configuration
└─ utils/            Pure helpers (formatting, slugs)
```

**Dependency direction:** `app → features → services → repositories → prisma`. Nothing lower
imports something higher. Services never import React; components never import Prisma.

### Decisions worth knowing

**Authorisation lives next to the data, not in middleware.** Sessions are database-backed so
an admin can revoke access instantly, which means validating one requires Prisma — and Prisma
cannot run on the Edge. `src/middleware.ts` therefore only does cookie-presence redirects for
UX. Every protected page and every mutation calls a guard from `src/lib/auth/guards.ts`. That
is the real boundary, and it also covers Server Actions, which middleware never sees.

**Server Actions are built by a factory.** `defineAction` composes validation, authentication,
rate limiting, logging and error mapping in the correct order, so the safe path is the short
one and an action cannot silently omit its authorisation check.

**The interface is Mongolian; English is one file away.** Every user-facing
string lives in `src/i18n/dictionaries/mn.ts`, and the `Dictionary` type is derived
from it. Components hold ids and icons, never copy. Adding English means creating
`en.ts` typed as `Dictionary` — every missing key is then a build error, so a
half-translated locale cannot ship. Locale resolves from the signed-in user's
`User.locale` and falls back to Mongolian.

**`next dev` and `next build` use separate output directories.** Turbopack (dev)
and webpack (build) write incompatible artifacts, and sharing one `.next` breaks
the dev server with a misleading font module-resolution error. Dev writes to
`.next-dev`; production is unchanged at `.next`. See `distDir` in `next.config.ts`.

**Money is `Decimal`, never `float`.** Every monetary column is Postgres `numeric`. Prices
carry four decimal places (marketplaces quote sub-cent unit prices), FX rates carry eight.
Percentages are stored as fractions.

**Orders snapshot everything.** Title, URL, price and the exact FX rate are copied onto the
order at submission. A marketplace changing its listing tomorrow must never alter what a
customer agreed to today.

**Soft deletes go through the repository layer.** Prisma has no global filter, so
`BaseRepository.notDeleted()` applies the predicate centrally — which is precisely why no
caller may reach for `prisma` directly.

**Marketplace integrations are honest about their status.** Most marketplaces publish no
public product-search API. `src/constants/marketplaces.ts` records the real state of each one
(`hasOfficialApi`, `adapterStatus`) with a note explaining why. No fabricated API clients
exist anywhere in this codebase, and none will be added.

---

## Before going to production

- [ ] Replace the placeholder testimonials in `src/features/marketing/content.ts` with real,
      attributable customer quotes — the file marks them clearly.
- [ ] Verify the Mongolian customs duty and VAT rates seeded in `prisma/seed.ts` against the
      current customs tariff, and add HS-specific overrides for excise and exempt goods.
- [ ] Replace placeholder shipping tariffs with contracted carrier rates.
- [ ] Configure `UPSTASH_REDIS_REST_URL` / `_TOKEN` — the in-memory rate limiter is
      per-instance and provides no real protection on serverless infrastructure.
- [ ] Set a real `EMAIL_FROM` on a domain verified in Resend.
- [ ] Tighten `script-src` in the CSP (see the note in `next.config.ts`).
- [ ] Replace the seeded placeholder FX rates by scheduling the exchange-rate job.

---

## License

Proprietary. All rights reserved.
#   a i - f i n d e r  
 