# Model tiers

Each row maps a supported model to its next lower tier. The catalog keeps transitions within the same provider. [Model catalog](lib/pricing.ts)

| Provider | Model ID | Next lower tier |
| --- | --- | --- |
| OpenAI | `gpt-5` | `gpt-5-mini` |
| OpenAI | `gpt-5-mini` | `gpt-5-nano` |
| OpenAI | `gpt-5-nano` | End of chain |
| Groq | `openai/gpt-oss-120b` | `openai/gpt-oss-20b` |
| Groq | `openai/gpt-oss-20b` | End of chain |

**Downgrade.** When `allowDowngrade` is enabled and the current model has a lower tier, the estimate prices all traffic at that next tier. Otherwise it keeps the chosen model. The list-price baseline always uses the original model. [Cost engine](lib/cost-engine.ts)

**Routing.** When `allowRouting` is enabled and the selected primary model has another lower tier, the engine prices an assumed 25% of the workload at that lower tier. The primary model may already reflect the downgrade step. Users choose whether these switches fit the workload. The engine estimates costs and leaves quality, latency, and context fit to the user's evaluation. [Workload validation](lib/workload.ts) · [Cost engine](lib/cost-engine.ts) · [Pricing sources](PRICING_SOURCES.md)
