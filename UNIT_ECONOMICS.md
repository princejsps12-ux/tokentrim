# Unit economics

TokenTrim is free to use. This document distinguishes provider rates, which determine the bill, from the app's conservative reservations. All figures are USD. No production average per intake has been measured. [Pricing sources](PRICING_SOURCES.md)

## Groq intake

- **Published list rates.** The intake uses `openai/gpt-oss-20b` at $0.17 per million uncached input tokens, $0.085 per million cached input tokens, and $0.36 per million output tokens. The list-price equivalent per request is `(uncached input × 0.17 + cached input × 0.085 + output × 0.36) / 1,000,000`. Actual charges depend on metered tokens and the account plan. The intake code does not retain token usage. [Pricing sources](PRICING_SOURCES.md)
- **Example assumption.** 1,000 uncached input tokens and 300 output tokens cost **$0.000278** at list price. The token counts are illustrative.
- **Budget assumption and code limit.** The code allows a 2,000-character description and up to 700 completion tokens. For budgeting it conservatively prices all 131,072 context tokens as uncached input and adds the full 700-token completion allowance. That yields **$0.02253424**. The database reserves **$0.023 per attempt**, rounded up from this upper estimate. [Intake implementation](lib/intake.ts) · [Quota migration](supabase/migrations/20261217163000_storage_and_quota.sql)
- **Published free-plan limits.** Groq lists 10 requests per minute, 100 per day, 8,000 tokens per minute, and 200,000 tokens per day for this model. Those limits are organization-wide and actual account limits can differ. [Groq rate limits](https://console.groq.com/docs/rate-limits)

## Resend email

- **Free-plan cost.** A single transactional report costs **$0** within Resend Free's published allowance of 100 emails per day and 3,000 per month. TokenTrim also allows at most 100 send attempts per UTC day. In the current sandbox, only the owner's test inbox can receive a report from `onboarding@resend.dev`. [Resend transactional pricing](https://resend.com/pricing?product=transactional) · [Architecture](ARCHITECTURE.md)
- **Paid comparison and budget assumption.** The published $0.90 overage per block of 1,000 on the Pro plan is equivalent to **$0.0009 per email** when a full block is used. TokenTrim rounds that comparison up and reserves **$0.001 per send attempt**. The estimate excludes the subscription charge and assumes fully used blocks. Partial blocks are billed in blocks of 1,000. [Resend overage billing](https://resend.com/changelog/pay-as-you-go-pricing) · [Quota migration](supabase/migrations/20261217163000_storage_and_quota.sql)

## Shared daily cap

The database enforces **$4.75 of reservations per UTC day** across Groq and Resend, regardless of app instance. With no email attempts, the app budget allows at most 206 intake attempts. With 100 email attempts reserved first, it allows at most 202 intake attempts. These are arithmetic ceilings based on the code's reservations. Provider limits, request rates, and earlier reservations can reduce actual throughput. Reservations are not refunded after timeouts or rejected provider calls. The cap excludes hosting, storage, provider subscriptions, taxes, and calls made outside TokenTrim.

## Hosting and storage assumptions

The take-home uses Vercel Hobby and Supabase Free for the deployment model. The relevant published allowances include 100 GB of fast data transfer and one million function invocations on Vercel Hobby, plus 500 MB of database space per Supabase Free project and 5 GB of egress. The cost examples assume usage stays within the selected free allowances. No hosting or storage cost per request has been measured. Free limits were checked on 19 Dec 2026. [Vercel Hobby limits](https://vercel.com/docs/plans/hobby) · [Supabase pricing](https://supabase.com/pricing)
