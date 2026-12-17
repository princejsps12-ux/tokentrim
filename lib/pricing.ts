export const PROVIDERS = ["openai", "groq"] as const;

type ModelPrice = {
  provider: (typeof PROVIDERS)[number];
  input: number;
  cachedInput: number;
  output: number;
  batchMultiplier: number;
  lowerTier: string | null;
};

// Public USD rates per million text tokens, verified 2026-12-17.
// See PRICING_SOURCES.md for the source and scope of each rate.
export const MODEL_PRICES = {
  "gpt-5": {
    provider: "openai", input: 1.25, cachedInput: 0.125, output: 10,
    batchMultiplier: 0.5, lowerTier: "gpt-5-mini",
  },
  "gpt-5-mini": {
    provider: "openai", input: 0.25, cachedInput: 0.025, output: 2,
    batchMultiplier: 0.5, lowerTier: "gpt-5-nano",
  },
  "gpt-5-nano": {
    provider: "openai", input: 0.05, cachedInput: 0.005, output: 0.4,
    batchMultiplier: 0.5, lowerTier: null,
  },
  "openai/gpt-oss-120b": {
    provider: "groq", input: 0.33, cachedInput: 0.165, output: 0.71,
    batchMultiplier: 0.5, lowerTier: "openai/gpt-oss-20b",
  },
  "openai/gpt-oss-20b": {
    provider: "groq", input: 0.17, cachedInput: 0.085, output: 0.36,
    batchMultiplier: 0.5, lowerTier: null,
  },
} as const satisfies Record<string, ModelPrice>;

export type ModelId = keyof typeof MODEL_PRICES;

export function isModelId(value: unknown): value is ModelId {
  return typeof value === "string" && Object.hasOwn(MODEL_PRICES, value);
}
