# Architecture

## Request paths

- The Next.js form validates manual input with Zod. The cost engine estimates each lever in TypeScript. The latest validated workload is stored in a short-lived HTTP-only browser cookie for the results page.
- The intake route validates description size, reserves quota in Supabase, and sends the description to Groq. Strict JSON output is validated again with Zod before it can populate a draft. When intake is unavailable, users can enter the same inputs manually.
- The results page displays the estimate and accepts an email address for a report. The server action checks the honeypot, validates the address, verifies the workload cookie, and checks per-IP quota. Supabase saves a result snapshot and lead in one transaction. A snapshot includes the validated workload and the computed figures. The result fingerprint and the unique result/email pair let repeat submissions reuse the existing record.

## Supabase

`saved_results` stores estimate snapshots. `leads` references them and stores a Resend message ID after successful API acceptance. The quota tables store per-action counters and one shared daily reservation row. Row-level security is enabled, and table and RPC permissions restrict the data API to the server's service role. Vercel's forwarded IP is turned into a keyed hash before storage. Local requests share a development bucket. [Vercel request headers](https://vercel.com/docs/headers/request-headers)

## Rate and budget controls

The database allows up to 10 intake and 5 lead attempts per IP per fixed 10-minute window. All app instances share the same counters. The database reserves spend atomically in integer millionths of a dollar up to **$4.75 per UTC day**. Intake reserves $0.023 per Groq attempt and email reserves $0.001 per Resend attempt. Resend also has an app-side ceiling of 100 attempts per UTC day. Reservations remain charged to the app budget even if the provider times out or declines the request. A failed quota lookup disables outbound calls. Manual calculation stays available.

The budget covers provider API usage reserved by this app at the documented rates. It is an application control, and provider account usage and invoices are tracked separately. See [Pricing sources](PRICING_SOURCES.md).

## Resend sandbox

Until a verified sender domain is configured and the application's sandbox policy is updated, only `princepandey98489@gmail.com` can receive a report from `onboarding@resend.dev`. Other users can save their email and read the report on the results page. Their submissions do not trigger a Resend call. Requests for the same lead use the same Resend idempotency key, and recorded receipts prevent repeat sends. [Verified sender setup](https://resend.com/changelog/official-n8n-node-for-resend) · [Resend idempotency keys](https://resend.com/changelog/idempotency-keys)
