"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { captureLead, type LeadStatus } from "../lib/lead-report";
import { createSharedResult, type ShareState } from "../lib/shared-results";
import { decodeWorkload, estimateCookie, parseWorkloadForm } from "../lib/workload-form";

export async function calculateEstimate(_state: string[], form: FormData): Promise<string[]> {
  const result = parseWorkloadForm(form);
  if (!result.success) {
    const labels: Record<string, string> = {
      useCase: "Use case",
      provider: "Provider",
      model: "Model",
      monthlyInputTokens: "Monthly input tokens",
      monthlyOutputTokens: "Monthly output tokens",
      monthlyRequests: "Monthly requests",
      currentMonthlySpend: "Current monthly spend",
      latency: "Latency requirement",
    };
    return result.error.issues.map(({ path, message }) => {
      const name = labels[String(path[0])];
      return name ? `${name} — ${message}` : message;
    });
  }

  const jar = await cookies();
  jar.set(estimateCookie, Buffer.from(JSON.stringify(result.data)).toString("base64url"), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
  redirect("/results");
}

export async function requestReport(_state: LeadStatus, form: FormData): Promise<LeadStatus> {
  const jar = await cookies();
  return captureLead(form, decodeWorkload(jar.get(estimateCookie)?.value), await headers());
}

export async function shareEstimate(): Promise<ShareState> {
  const jar = await cookies();
  return createSharedResult(decodeWorkload(jar.get(estimateCookie)?.value), await headers());
}
