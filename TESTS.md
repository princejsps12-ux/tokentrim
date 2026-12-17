# Tests

Run `npm test` with Node 24. GitHub Actions also runs lint, type checking, and the production build.

| Suite | Coverage |
| --- | --- |
| Cost engine and workload schema | Each lever, cache and batch allocation, fixed order, reconciliation, zero usage, and invalid inputs |
| Groq draft intake | Valid drafts with unknown fields, request length, missing configuration, provider and transport failures, invalid JSON or types, mismatched provider and model, and truncated responses |
| Manual workload | Numeric parsing and zero usage, required inputs, and validation when loading a browser estimate |

The intake suite mocks network requests. Local production smoke checks used a synthetic description to verify real Groq autofill, confirmed manual fallback preserves existing form values, and checked that the results accessibility tree includes each lever and its monthly savings.
