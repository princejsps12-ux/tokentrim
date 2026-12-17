import { z } from "zod";
import { isModelId, MODEL_PRICES, PROVIDERS, type ModelId } from "./pricing";

const monthlyCount = z.int().min(0).max(1_000_000_000_000);

export const workloadSchema = z.strictObject({
  useCase: z.string().trim().min(1).max(500),
  provider: z.enum(PROVIDERS),
  model: z.custom<ModelId>(isModelId, "Choose a supported model."),
  monthlyInputTokens: monthlyCount,
  monthlyOutputTokens: monthlyCount,
  monthlyRequests: monthlyCount,
  currentMonthlySpend: z.number().min(0).max(1_000_000_000),
  latency: z.enum(["interactive", "flexible", "offline"]),
  cachingEligible: z.boolean(),
  batchEligible: z.boolean(),
  allowDowngrade: z.boolean().default(false),
  allowRouting: z.boolean().default(false),
  commitmentEligible: z.boolean().default(false),
}).superRefine((workload, context) => {
  if (MODEL_PRICES[workload.model].provider !== workload.provider) {
    context.addIssue({
      code: "custom",
      path: ["model"],
      message: "Choose a model from the selected provider.",
    });
  }
});

export type Workload = z.output<typeof workloadSchema>;
