import { createHash } from "node:crypto";
import { z } from "zod";
import { consumeQuota } from "./abuse-controls";
import { estimateCosts, type CostEstimate } from "./cost-engine";
import { supabaseRest } from "./supabase-server";
import type { Workload } from "./workload";

const SANDBOX_RECIPIENT = "princepandey98489@gmail.com";
const SANDBOX_SENDER = "TokenTrim <onboarding@resend.dev>";

const emailSchema = z.string().trim().max(254).toLowerCase().pipe(z.email());
const leadRow = z.tuple([z.object({ lead_id: z.uuid(), message_id: z.string().nullable() })]);
const resendReceipt = z.object({ id: z.string().min(1) });

const messages = {
  invalid: "Enter a valid email address.",
  missing: "Calculate a savings estimate before requesting an email.",
  storage: "We couldn't save your request right now. Try again in a few minutes.",
  rate: "Too many requests from this connection. Wait up to 10 minutes and try again.",
  sandbox: "Email saved. The current email sandbox only delivers to the owner’s test address. You can read your full report here.",
  unavailable: "Email saved. Delivery is temporarily unavailable. You can read your full report here.",
  quota: "Email saved. The daily delivery limit has been reached. You can read your full report here.",
  failed: "Email saved, but delivery could not be confirmed. You can retry or read your full report here.",
  sent: "Your savings report was sent.",
} as const;

export type LeadStatus = { message: string; error?: boolean };

function money(value: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value);
}

function reportText(workload: Workload, estimate: CostEstimate) {
  const labels = {
    downgrade: "Model downgrade",
    caching: "Prompt caching",
    batch: "Batch API",
    routing: "Model routing",
    commitment: "Committed use",
  } as const;
  return [
    "Your TokenTrim report",
    "",
    `Workload: ${workload.useCase}`,
    `Model: ${workload.model}`,
    `Reported monthly spend: ${money(estimate.reportedSpend)}`,
    `Monthly list-price baseline: ${money(estimate.baselineCost)}`,
    `Estimated monthly cost after savings: ${money(estimate.optimizedCost)}`,
    `Potential monthly savings: ${money(estimate.totalSavings)}`,
    "",
    "Additional monthly savings by lever",
    ...estimate.levers.map(({ id, savings }) => `${labels[id]}: ${money(savings)}`),
    "",
    "Amounts are estimates based on public list pricing and the selected savings options.",
  ].join("\n");
}

async function sendReport(key: string, email: string, leadId: string, text: string) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      "Idempotency-Key": `tokentrim-report/${leadId}`,
    },
    body: JSON.stringify({
      from: SANDBOX_SENDER,
      to: [email],
      subject: "Your TokenTrim savings report",
      text,
    }),
  });
  if (!response.ok) throw new Error("Email delivery request failed.");
  return resendReceipt.parse(await response.json()).id;
}

export async function captureLead(form: FormData, workload: Workload | null, headers: Headers): Promise<LeadStatus> {
  const trap = form.get("companyWebsite");
  if (trap !== null && trap !== "") return { message: messages.sent };
  const email = emailSchema.safeParse(form.get("email"));
  if (!email.success) return { message: messages.invalid, error: true };
  if (!workload) return { message: messages.missing, error: true };

  const rate = await consumeQuota("lead", headers);
  if (rate === "rate_limit") return { message: messages.rate, error: true };
  if (rate !== "allowed") return { message: messages.storage, error: true };

  const estimate = estimateCosts(workload);
  const fingerprint = createHash("sha256").update(JSON.stringify([workload, estimate])).digest("hex");

  let lead: z.infer<typeof leadRow>[0];
  try {
    [lead] = leadRow.parse(await supabaseRest("rpc/tokentrim_capture_lead", {
      method: "POST",
      body: { p_email: email.data, p_fingerprint: fingerprint, p_workload: workload, p_estimate: estimate },
    }));
  } catch {
    return { message: messages.storage, error: true };
  }

  if (lead.message_id) return { message: messages.sent };
  if (email.data !== SANDBOX_RECIPIENT) return { message: messages.sandbox };

  const resendKey = process.env.RESEND_API_KEY;
  if (!resendKey) return { message: messages.unavailable };
  const budget = await consumeQuota("email", headers);
  if (budget === "daily_limit") return { message: messages.quota };
  if (budget !== "allowed") return { message: messages.unavailable };

  try {
    const id = await sendReport(resendKey, email.data, lead.lead_id, reportText(workload, estimate));
    await supabaseRest(`leads?id=eq.${lead.lead_id}`, {
      method: "PATCH",
      body: { resend_message_id: id },
    });
    return { message: messages.sent };
  } catch {
    return { message: messages.failed, error: true };
  }
}
