# Model tiers

| Provider | Starting tier | Lower tier | Lowest tier |
| --- | --- | --- | --- |
| OpenAI | GPT-5 (`gpt-5`) | GPT-5 mini (`gpt-5-mini`) | GPT-5 nano (`gpt-5-nano`) |
| Groq | GPT-OSS 120B (`openai/gpt-oss-120b`) | GPT-OSS 20B (`openai/gpt-oss-20b`) | GPT-OSS 20B is the final option |

These are the app's ordering choices for supported models within each provider. Workload owners decide whether their traffic can use smaller models. The tool estimates savings without benchmarking output quality, latency, or fit against context and output limits.

See [Pricing sources](PRICING_SOURCES.md) for rate details.
