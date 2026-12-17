import { workloadSchema } from "./workload";

export const estimateCookie = "tokentrim-workload";

export function parseWorkloadForm(form: FormData) {
  function number(name: string) {
    const raw = form.get(name);
    return typeof raw === "string" && raw.trim() !== "" ? Number(raw) : undefined;
  }

  return workloadSchema.safeParse({
    useCase: form.get("useCase"),
    provider: form.get("provider"),
    model: form.get("model"),
    monthlyInputTokens: number("monthlyInputTokens"),
    monthlyOutputTokens: number("monthlyOutputTokens"),
    monthlyRequests: number("monthlyRequests"),
    currentMonthlySpend: number("currentMonthlySpend"),
    latency: form.get("latency"),
    cachingEligible: form.get("cachingEligible") === "on",
    batchEligible: form.get("batchEligible") === "on",
    allowDowngrade: form.get("allowDowngrade") === "on",
    allowRouting: form.get("allowRouting") === "on",
    commitmentEligible: form.get("commitmentEligible") === "on",
  });
}

export function decodeWorkload(value: string | undefined) {
  if (!value) return null;
  try {
    const result = workloadSchema.safeParse(JSON.parse(Buffer.from(value, "base64url").toString("utf8")));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
