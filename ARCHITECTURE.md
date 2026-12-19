# Architecture

## Stack and data flow

TokenTrim runs on Vercel Hobby with Next.js App Router, React, TypeScript, and Tailwind CSS. Zod validates workload inputs and provider responses. Groq extracts workload drafts, Supabase Postgres stores snapshots and enforces quotas, and Resend delivers email reports. GitHub Actions runs ESLint, TypeScript, Vitest, the Postgres migration checks, and the Next.js production build.

1. **Workload entry.** Users can fill the form by hand or send up to 2,000 characters to `POST /api/intake`. The route validates the description, reserves quota in Supabase, and asks Groq's `openai/gpt-oss-20b` for strict JSON with a 700-token completion ceiling. Zod validates the response and accepts unknown draft fields as null. Users review the draft. Missing configuration, exhausted quotas, invalid output, and provider failures keep the manual form available.
2. **Calculation.** A server action validates the completed workload and stores it for eight hours in an HTTP-only, SameSite Lax cookie that is Secure in production. The results route revalidates the cookie, runs the deterministic engine, and renders the monthly figures and accessible per-lever chart. The manual calculation uses no provider APIs.
3. **Email.** The report action drops submissions with a filled honeypot, validates and normalizes the email, revalidates the workload, and checks per-IP quota. An RPC saves the result snapshot and lead in one transaction. Eligible sandbox sends reserve email quota before the Resend call.
4. **Sharing.** Creating a link explicitly publishes the snapshot, which can also be created without requesting email. The public route and social image read the saved figures, so pricing changes leave existing shares intact.

## Cost engine

`lib/cost-engine.ts` prices monthly input and output tokens at public list rates for the selected model. The reported bill is displayed separately. Workload owners choose which levers apply. The engine uses this fixed order:

1. **Model downgrade.** Move traffic down one tier when allowed and the catalog has a lower tier.
2. **Prompt caching.** Price an assumed 40% of eligible synchronous input tokens at the cache-hit rate.
3. **Batch.** Move an assumed 50% of eligible offline traffic to the provider's batch rates.
4. **Routing.** Reprice an assumed 25% of the traffic mix one tier below the current primary model when allowed and available. The routed share uses the same assumed input/output and synchronous/batch mix.
5. **Commitment.** Apply a hypothetical 20% discount to the remaining cost when enabled.

Batch input and output use batch rates. Cache savings apply only to eligible input in the remaining synchronous share, so the same tokens cannot receive both discounts. Each lever records the difference between the previous and new totals. Those differences reconcile to the list-price baseline minus the optimized estimate. [Pricing sources](PRICING_SOURCES.md) · [Model tiers](MODEL_TIERS.md)

## Supabase and abuse controls

| Table | Purpose |
| --- | --- |
| `saved_results` | Stores validated workload and estimate JSON. A unique fingerprint reuses identical snapshots. `shared_at` controls whether the public routes can read the result. |
| `leads` | Stores a normalized email and a reference to its saved result. The result/email pair is unique. A Resend message ID records provider acceptance. |
| `tokentrim_rate_windows` | Counts attempts by action, keyed IP hash, and fixed ten-minute window. |
| `tokentrim_daily_spend` | Holds the UTC-day total in integer millionths of a dollar and counts reserved email attempts. |

Row-level security is enabled. Direct table access and the RPCs are limited to the server's service role. On Vercel, the backend uses the platform's forwarded IP and stores an HMAC of it. Local requests share one development bucket. The database allows up to 10 AI intakes, 5 lead requests, and 10 share requests per IP per fixed ten-minute window. [Vercel request headers](https://vercel.com/docs/headers/request-headers)

A single database row atomically limits Groq and Resend reservations to **$4.75 per UTC day**. An AI attempt reserves $0.023 and an email attempt reserves $0.001. The app also caps email at 100 attempts per UTC day. Reservations are kept on timeouts and provider failures. If the quota check fails or the next reservation would exceed the cap, the app skips the outbound call. Manual calculation remains available. [Unit economics](UNIT_ECONOMICS.md)

## Resend sandbox

With the current sandbox sender `onboarding@resend.dev`, delivery is limited to `princepandey98489@gmail.com`. For other addresses, the app stores the lead, explains the delivery limit, and leaves the report on screen. Delivery to other recipients requires a verified sender domain and an update to the app's sandbox policy. The send uses a lead-specific Resend idempotency key, and a saved receipt prevents repeat sends. [Resend sender setup](https://resend.com/changelog/official-n8n-node-for-resend) · [Resend idempotency keys](https://resend.com/changelog/idempotency-keys)

## Share pages and OG images

`/r/[id]` validates the UUID and reads only explicitly shared rows. The public page exposes the model and estimated figures, keeps the workload description, reported spend, and lead email private, and uses `noindex, nofollow`. Its file-based `opengraph-image.tsx` uses `next/og` to render a 1200 × 630 PNG from the same public snapshot. Unknown or unpublished IDs return 404.
