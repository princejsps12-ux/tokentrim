# Pricing sources

Verified on **17 December 2026 (IST)**. All catalog rates below are USD per one million text tokens on standard direct API endpoints.

| Provider / model | Input | Cache-hit input | Output | Official source | Verified |
| --- | ---: | ---: | ---: | --- | --- |
| OpenAI · `gpt-5` | $1.25 | $0.125 | $10.00 | [GPT-5 model page](https://developers.openai.com/api/docs/models/gpt-5) | 2026-12-17 |
| OpenAI · `gpt-5-mini` | $0.25 | $0.025 | $2.00 | [GPT-5 mini model page](https://developers.openai.com/api/docs/models/gpt-5-mini) | 2026-12-17 |
| OpenAI · `gpt-5-nano` | $0.05 | $0.005 | $0.40 | [GPT-5 nano model page](https://developers.openai.com/api/docs/models/gpt-5-nano) | 2026-12-17 |
| Groq · `openai/gpt-oss-120b` | $0.33 | $0.165 | $0.71 | [Groq model prices](https://console.groq.com/docs/models), [cache pricing](https://console.groq.com/docs/prompt-caching#pricing) | 2026-12-17 |
| Groq · `openai/gpt-oss-20b` | $0.17 | $0.085 | $0.36 | [Groq model prices](https://console.groq.com/docs/models), [cache pricing](https://console.groq.com/docs/prompt-caching#pricing) | 2026-12-17 |

Groq cache-hit rates above are derived at 50% of standard input pricing. Groq Batch charges 50% of standard rates for input and output and excludes an additional cache discount. [Groq Batch pricing](https://console.groq.com/docs/batch)

OpenAI Batch advertises a 50% reduction for asynchronous jobs with a 24-hour completion window. The estimate uses 50% of the standard input and output rates and excludes potential batch cache savings. [OpenAI Batch guide](https://developers.openai.com/api/docs/guides/batch)

TokenTrim assumes cache hits for 40% of synchronous input tokens, batch processing for 50% of eligible offline traffic, and routing for 25% of traffic when enabled. These are scenario assumptions. The 20% committed-use discount is a take-home scenario applied only when explicitly enabled. Confirm contracted terms before using it for budgeting. All percentages were recorded on 2026-12-17.
