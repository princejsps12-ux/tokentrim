# Retrospective

## What was built

TokenTrim shipped a public calculator with manual entry, AI-assisted workload drafts, and a deterministic savings breakdown. Users can save opt-in public reports with social preview images and request an email report. Supabase handles the stored reports, leads, and shared quotas. Codex was the main coding tool. The project owner set the milestones, supplied access for deployment and provider tests, and conducted and supplied the three customer conversations. [Architecture](ARCHITECTURE.md) · [Development log](DEVLOG.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md)

## What worked

- The cost engine separates list-price savings from the reported bill. Tests cover the five levers, their ordering, and how cached and batch traffic are priced.
- The production checks exercised manual and Groq intake, results, share links, social preview images, and sandbox email. The 20 Dec check recorded Resend acceptance for the test report.
- The first mobile Lighthouse audit identified a missing favicon. Once the app icons were deployed, Best Practices rose from 96 to 100 on both checked pages. [Tests and Lighthouse](TESTS.md) · [Metrics](METRICS.md)

## What fell short

- The Resend sandbox delivers only to the owner's test inbox. Other addresses can save their email and read the on-screen report.
- The estimator covers five models across OpenAI and Groq. The conversations also mention Claude and Gemini, which are outside the catalog.
- The project recorded three conversations with people who used paid APIs. The repository has no verified paying TokenTrim users or evidence of broader adoption. The app is free, and the conversations document discovery. [Model tiers](MODEL_TIERS.md) · [Customer conversations](CUSTOMER_CONVERSATIONS.md) · [Unit economics](UNIT_ECONOMICS.md)

## What I would do next

- Test real workloads with people who pay for supported models. Ask them to reconcile the estimate with their provider invoice and evaluate the output of the suggested model.
- Verify an email sender domain, update the sandbox policy, and test delivery to other recipients.
- Measure intake usage and the completion funnel before interpreting demand, and use feedback to prioritize any additional model coverage. [GTM](GTM.md) · [Metrics](METRICS.md)

## What I personally learned

### What did you personally learn about how people manage LLM API costs?

> All three friends only started to manage costs after a surprise: long conversations, a test that used too many tokens, or forgetting to limit calls. Their main way to save is using cheaper models for easy tasks. None of them use caching or batch APIs, and two said they don't know much about them yet. They said they would trust a tool only if it keeps their data and API keys safe and shows accurate numbers.

### What did you personally learn from building TokenTrim with Codex?

> Codex was fast at building the app and writing tests, but I still had to check its work myself. For example, the first Lighthouse run found a favicon problem I would not have seen otherwise, and the sandbox email only delivers to the account owner, so I had to test and document that limit. I also learned to give it small, clear prompts with exact rules, like "use today's date only" and "do not invent numbers", and to check the commit history afterward.

### What would you personally do differently on your next build?

> I would talk to real users much earlier. I only asked my friends after the app was built, so their answers could not shape the first version. I would also check Lighthouse and the favicon during the build, not after, and set up a real domain for email so reports reach any user, not only the account owner. And I would spread the commits across the days as I worked, instead of building most of the app in one evening.
