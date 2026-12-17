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
