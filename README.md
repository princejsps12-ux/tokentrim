# TokenTrim

TokenTrim is a free LLM cost optimizer for Meterline. Enter monthly usage by hand or ask Groq to fill a draft. Review your inputs, then calculate estimated savings.

## Local development

Use Node 24 and npm.

```sh
npm ci
npm run dev
```

`npm run lint`, `npm run typecheck`, `npm test`, and `npm run build` are also run by GitHub Actions.

To enable AI intake locally, configure Groq and Supabase in the ignored `.env.local` file and apply the migration. To enable report delivery, configure Resend as well. The manual calculator works without provider credentials. Review any AI-filled values before submitting. Results can be reopened in the same browser for up to eight hours.

## Storage and report delivery

Link the intended Supabase project and apply the migration under `supabase/migrations` with `supabase db push --linked`. Keep the service-role key on the server. Requesting a report saves the email and its estimate together.

Resend sandbox delivery uses `onboarding@resend.dev` and is available only to `princepandey98489@gmail.com`. Other addresses see a confirmation that their email was saved and can read the full report on the results page. Broader delivery requires verifying a sender domain and updating the app's sandbox policy.

The app reserves up to $4.75 per UTC day across Groq and Resend. It switches AI intake back to the manual form when a reservation would exceed that limit. See [Architecture](ARCHITECTURE.md) for rate limits and how the budget is enforced.

## Cost model

The baseline multiplies monthly input and output tokens by public USD list rates. Reported spend is carried through independently so a bill with taxes, credits, add-ons, or existing discounts can be compared with the estimate. Request count is captured for workload context. The catalog rates are per token.

1. **Model downgrade** moves all traffic down one tier when enabled.
2. **Prompt caching** applies the cache-hit rate to 40% of synchronous input tokens when eligible.
3. **Batch** moves 50% of eligible offline traffic to batch pricing. That share is priced at the batch rate for input and output, and the remaining synchronous share keeps its modeled cache benefit. The batch line reports the additional saving after caching.
4. **Routing** reprices 25% of the traffic mix one tier below the model already selected, when enabled and a lower tier exists. The routed share carries the same assumed input/output and synchronous/batch mix.
5. **Commitment** applies a hypothetical 20% discount to the remaining cost when enabled.

Every lever reports the change from the previous stage. The engine keeps full numeric precision for totals.

See [pricing sources](PRICING_SOURCES.md) and [model tiers](MODEL_TIERS.md).
