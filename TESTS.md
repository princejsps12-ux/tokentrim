# Tests

Run `npm test` with Node 24. GitHub Actions also runs lint, type checking, and the production build.

| Suite | Coverage |
| --- | --- |
| Cost engine and workload schema | Each lever, cache and batch allocation, fixed order, reconciliation, zero usage, and invalid inputs |
| Groq draft intake | Valid drafts with unknown fields, request length, missing configuration, provider and transport failures, invalid JSON or types, mismatched provider and model, and truncated responses |
| Lead capture and protected intake | Email validation, honeypot, rate limit, sandbox delivery, Resend receipt and retries, the daily spend guard, and fail-closed quota checks |
| Manual workload | Numeric parsing and zero usage, required inputs, and validation when loading a browser estimate |

The intake suite mocks network requests. Local production smoke checks used a synthetic description to verify real Groq autofill, confirmed manual fallback preserves existing form values, and checked that the results accessibility tree includes each lever and its monthly savings.

Run `psql -X -v ON_ERROR_STOP=1 -f supabase/tests/quota.sql` against a disposable Postgres database after applying the migration. The SQL test checks per-IP separation, the combined daily budget at its exact boundary, the email-only ceiling, repeat submissions, and anonymous access. The test rolls back its changes.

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
