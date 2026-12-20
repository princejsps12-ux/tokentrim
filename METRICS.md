# Metrics

## Verified as of 20 Dec 2026 (IST)

| Metric | Recorded value |
| --- | --- |
| Vitest | 55 passing cases across 7 test files on 20 Dec. The repository also has a separate Postgres test script. |
| Customer conversations | 3 real WhatsApp conversations recorded on 19 Dec. |
| Commit days | 4 distinct IST dates on `main` as of 20 Dec. Commits were made on 17, 18, 19, and 20 Dec. |
| Production flow | At 390 px and 1440 px on 20 Dec, Groq autofill, calculation, and sharing passed. Both email requests used the same test estimate and reused one stored Resend acceptance receipt. |

[Tests and Lighthouse](TESTS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md)

## Mobile Lighthouse

Latest recorded production run on 19 Dec, after the favicon fix.

| Page | Performance | Accessibility | Best Practices | SEO |
| --- | ---: | ---: | ---: | ---: |
| Home | 100 | 100 | 100 | 100 |
| Shared result | 99 | 100 | 100 | 60 |

The shared result is intentionally unlisted using `noindex, nofollow`. [Audit setup and findings](TESTS.md#lighthouse)

## Cost per Groq intake

| Figure | Value | Meaning |
| --- | ---: | --- |
| App reservation per attempt | $0.023 | Amount the code reserves against the $4.75 UTC daily budget. |
| Conservative list-price estimate | $0.02253424 | **Budget assumption.** Prices the full model context as uncached input and adds the maximum completion allowance. |
| Illustrative list-price example | $0.000278 | **Example assumption.** 1,000 uncached input tokens and 300 output tokens. |

Actual charges depend on token usage and plan. A production average has not been measured. [Rates and calculations](UNIT_ECONOMICS.md#groq-intake)

## Metrics to track after launch

- **Outreach.** Invitations, replies, and qualified participants by channel. Define qualified as paying for an LLM API and having a workload on a supported model.
- **Calculator funnel.** Form starts and completed estimates by entry mode. Calculate completion rate as finished estimates divided by form starts.
- **Intake reliability.** Groq attempts, valid drafts, and fallbacks by cause, including quota and provider status. Track measured provider usage and cost per attempt separately from reservations.
- **Report actions.** Share links created, share pages opened, report requests, and Resend acceptances. Track sandbox exclusions separately from send failures.
- **Estimate usefulness.** Ask whether the per-model savings were clear, why a baseline differed from a bill, and whether a suggested model is worth evaluating on the workload.
- **Guardrails.** Track daily reservations and provider charges separately, along with cap rejections, browser errors, and production Lighthouse checks.
