import { afterEach, describe, expect, it, vi } from "vitest";
import { extractWorkload, INTAKE_MODEL, intakeRequestSchema, MAX_COMPLETION_TOKENS } from "./intake";
import { INTAKE_FALLBACK, MAX_DESCRIPTION_LENGTH } from "./intake-copy";

const draft = {
  useCase: "Support summaries",
  provider: "openai",
  model: "gpt-5-mini",
  monthlyInputTokens: 10_000,
  monthlyOutputTokens: 1_000,
  monthlyRequests: null,
  currentMonthlySpend: null,
  latency: "offline",
  cachingEligible: null,
  batchEligible: true,
};
const fallback = { ok: false, message: INTAKE_FALLBACK };

function completion(content: string, finish = "stop") {
  return Response.json({ choices: [{ finish_reason: finish, message: { content } }] });
}

afterEach(() => vi.unstubAllGlobals());

describe("Groq intake", () => {
  it("validates an extracted draft and keeps unknown values blank", async () => {
    const fetch = vi.fn().mockResolvedValue(completion(JSON.stringify(draft)));
    vi.stubGlobal("fetch", fetch);
    expect(await extractWorkload("Our support workload", "test-key")).toEqual({ ok: true, draft });
    const [, request] = fetch.mock.calls[0];
    expect(JSON.parse(request.body)).toMatchObject({
      model: INTAKE_MODEL,
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      response_format: { type: "json_schema", json_schema: { strict: true } },
      messages: [{ role: "system" }, { role: "user", content: "Our support workload" }],
    });
  });

  it("falls back without making a request when no key is configured", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    expect(await extractWorkload("Our workload", undefined)).toEqual(fallback);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("falls back when Groq rejects the request", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    expect(await extractWorkload("Our workload", "test-key")).toEqual(fallback);
  });

  it("falls back when the transport fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network failure")));
    expect(await extractWorkload("Our workload", "test-key")).toEqual(fallback);
  });

  it.each([
    "not JSON",
    JSON.stringify({ ...draft, monthlyInputTokens: "10,000" }),
    JSON.stringify({ ...draft, provider: "groq" }),
    JSON.stringify({ ...draft, extra: true }),
    JSON.stringify(Object.fromEntries(Object.keys(draft).map((key) => [key, null]))),
  ])("falls back when the model sends invalid content %#", async (content) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(completion(content)));
    expect(await extractWorkload("Our workload", "test-key")).toEqual(fallback);
  });

  it("falls back when the output is truncated", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(completion(JSON.stringify(draft), "length")));
    expect(await extractWorkload("Our workload", "test-key")).toEqual(fallback);
  });

  it("limits descriptions before calling the provider", () => {
    expect(intakeRequestSchema.safeParse({ description: "" }).success).toBe(false);
    expect(intakeRequestSchema.safeParse({ description: "x".repeat(MAX_DESCRIPTION_LENGTH + 1) }).success).toBe(false);
    expect(intakeRequestSchema.parse({ description: "  Save my workload  " }).description).toBe("Save my workload");
  });
});
