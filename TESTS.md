# Tests

Run `npm test` with Node 24. GitHub Actions runs lint, type checking, all 55 Vitest cases, the SQL checks, and the production build.

## Test files

| File | Coverage |
| --- | --- |
| [`lib/cost-engine.test.ts`](lib/cost-engine.test.ts) | List-price baseline and separate reported spend, all five levers, ineligible workloads, cache and batch separation, fixed order, savings reconciliation, zero usage, and workload validation. |
| [`lib/workload-form.test.ts`](lib/workload-form.test.ts) | Numeric fields, zero usage, checkbox parsing, invalid inputs, and restoring or rejecting browser cookie data. |
| [`lib/intake.test.ts`](lib/intake.test.ts) | Valid and partial Groq drafts, description length, missing credentials, invalid or truncated output, network and provider failures, and manual fallback. |
| [`app/api/intake/route.test.ts`](app/api/intake/route.test.ts) | Daily spend exhaustion or an unavailable quota store blocks Groq and leaves manual intake available. |
| [`lib/abuse-controls.test.ts`](lib/abuse-controls.test.ts) | Trusted IP headers, IPv6 normalization, HMAC hashing before quota checks, and fail-closed behavior. |
| [`lib/lead-report.test.ts`](lib/lead-report.test.ts) | Invalid email, honeypot, per-IP lead limit, sandbox delivery, safe daily-budget exhaustion, provider rejection and retry, and receipt-based duplicate prevention. |
| [`lib/shared-results.test.ts`](lib/shared-results.test.ts) | Explicit publication, rate-limit feedback, UUID validation, public report fields, private and missing results, and malformed stored estimates. |
| [`supabase/tests/quota.sql`](supabase/tests/quota.sql) | Per-IP separation, the exact shared budget boundary, the email-only ceiling, duplicate lead behavior, stable opt-in share IDs, share limits, and anonymous access denial. |

GitHub Actions applies all migrations to disposable Postgres before running the SQL file. For a local run, use `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/quota.sql` against a disposable database with the migrations and Supabase roles in place. The SQL test rolls back its changes.

The Vitest suites mock external APIs. Production smoke checks separately verified the manual calculator, live Groq autofill, the labeled savings chart, lead capture and sandbox messaging, and a public share page and its OG image.

## Lighthouse

### 18 Dec 2026 (IST)

Lighthouse CLI 13.9.0 with Headless Chrome 159. The audits used mobile emulation at 412 × 823 CSS pixels and simulated throttling. Scores are from one navigation audit per page.

| Production page | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| [Home](https://tokentrim-rouge.vercel.app/) | 99 | 100 | 96 | 100 |
| [Share page](https://tokentrim-rouge.vercel.app/r/d8af9655-1af2-4b13-bd5d-0e79c0e2822d) | 99 | 100 | 96 | 60 |

- Both pages logged a console error because `/favicon.ico` returned HTTP 404. This was the only scored Best Practices failure on either page.
- Home had a 3.7 s Speed Index. Lighthouse estimated 52 KiB of unused JavaScript and 90 ms of potential savings from render-blocking CSS.
- The share page had 60 ms of Total Blocking Time. Lighthouse estimated 30 KiB of unused JavaScript and 130 ms of potential savings from render-blocking CSS. It also flagged `Cache-Control: no-store` as preventing back/forward cache restoration.
- The share page intentionally sends `noindex, nofollow` for unlisted reports. Lighthouse flagged the indexing directive as the reason for the lower SEO score.

Both pages met the mobile targets of 85 Performance, 90 Accessibility, and 90 Best Practices. Audit findings were recorded for the 19 Dec follow-up.

### 19 Dec 2026 (IST)

Re-ran both production pages after deploying the favicon and app icons. Used Lighthouse CLI 13.9.0, Headless Chrome 159, and the same mobile emulation and simulated throttling as the baseline.

| Production page | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| [Home](https://tokentrim-rouge.vercel.app/) | 100 | 100 | 100 | 100 |
| [Share page](https://tokentrim-rouge.vercel.app/r/d8af9655-1af2-4b13-bd5d-0e79c0e2822d) | 99 | 100 | 100 | 60 |

- The favicon, app icon, and Apple touch icon all returned HTTP 200. The console-error audit passed on both pages, and Best Practices rose from 96 to 100.
- Lighthouse still flagged unused JavaScript and render-blocking CSS on both routes. It also flagged back/forward cache restoration on the share page. The share page's intentional `noindex, nofollow` directive still accounts for the SEO score of 60.
- Both pages met all three mobile targets.
