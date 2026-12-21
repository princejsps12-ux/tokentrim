# TokenTrim

TokenTrim is a free LLM API cost estimator for the Meterline take-home. Enter monthly usage for a supported OpenAI or Groq model, or describe the workload and review the draft that Groq fills in. The calculator compares published list-price costs with a modeled workload and shows the estimated monthly savings from each selected change.

[Open TokenTrim](https://tokentrim-rouge.vercel.app/) · [View a sample shared estimate](https://tokentrim-rouge.vercel.app/r/02013359-1416-4ee4-b33c-633f5a241821)

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Manual calculation works without provider credentials. To exercise AI intake, sharing, or email, create a gitignored `.env.local` using `.env.example` as a template and configure the relevant services. For a new Supabase project, link the intended project and apply the migrations under `supabase/migrations` with `supabase db push --linked`.

### Environment variable names

- `GROQ_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`

Keep the Groq, Supabase service-role, and Resend keys on the server. Resend sandbox delivery is limited to the owner's test inbox. Other addresses can save a lead and use the on-screen report. See the [architecture](ARCHITECTURE.md) for the daily budget, privacy boundaries, and sender configuration.

## Run checks

```sh
npm run lint
npm run typecheck
npm test
npm run build
```

GitHub Actions also applies the Supabase migrations to a disposable Postgres database and runs the SQL quota tests. See the [test inventory and Lighthouse results](TESTS.md).

## How savings are calculated

The baseline prices monthly input and output tokens using public USD list rates. The reported bill is displayed separately. The engine applies model downgrade, prompt caching, batch, routing, and a modeled commitment discount in that order. Each line shows the incremental saving from that step. Cached input belongs to the synchronous share and batch traffic uses batch rates, so the same tokens receive one rate. See the [architecture and cost model](ARCHITECTURE.md#cost-engine).

## Project documentation

| Topic | Documents |
| --- | --- |
| Implementation and validation | [Architecture](ARCHITECTURE.md), [Tests and Lighthouse](TESTS.md), [Prompts](PROMPTS.md) |
| Pricing and costs | [Pricing sources](PRICING_SOURCES.md), [Model tiers](MODEL_TIERS.md), [Unit economics](UNIT_ECONOMICS.md) |
| Product research and plans | [Customer conversations](CUSTOMER_CONVERSATIONS.md), [GTM](GTM.md), [Landing copy](LANDING_COPY.md), [Metrics](METRICS.md) |
| Build and reflection | [Development log](DEVLOG.md), [Build log](BUILD_LOG.md), [Retrospective](RETRO.md) |
