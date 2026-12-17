import { describe, expect, it } from "vitest";
import { decodeWorkload, parseWorkloadForm } from "./workload-form";

function sampleForm() {
  const form = new FormData();
  for (const [name, value] of Object.entries({
    useCase: "Classify tickets",
    provider: "groq",
    model: "openai/gpt-oss-20b",
    monthlyInputTokens: "12000",
    monthlyOutputTokens: "0",
    monthlyRequests: "100",
    currentMonthlySpend: "1.25",
    latency: "offline",
    batchEligible: "on",
  })) form.set(name, value);
  return form;
}

describe("manual workload", () => {
  it("accepts zero tokens and parses selected savings options", () => {
    expect(parseWorkloadForm(sampleForm())).toMatchObject({
      success: true,
      data: {
        monthlyInputTokens: 12000,
        monthlyOutputTokens: 0,
        currentMonthlySpend: 1.25,
        batchEligible: true,
        cachingEligible: false,
      },
    });
  });

  it("rejects blank counts and mismatched provider/model pairs", () => {
    const form = sampleForm();
    form.set("monthlyOutputTokens", "");
    form.set("provider", "openai");
    const result = parseWorkloadForm(form);
    expect(result.success).toBe(false);
    expect(result.error?.issues.map(({ path }) => path[0])).toContain("monthlyOutputTokens");
  });

  it("restores a valid estimate and rejects malformed or invalid cookie data", () => {
    const data = parseWorkloadForm(sampleForm()).data;
    expect(decodeWorkload(Buffer.from(JSON.stringify(data)).toString("base64url"))).toEqual(data);
    expect(decodeWorkload("garbage")).toBeNull();
    expect(decodeWorkload(Buffer.from("{}").toString("base64url"))).toBeNull();
  });
});
