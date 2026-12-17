import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LeadForm } from "./lead-form";
import { ShareForm } from "./share-form";
import { SavingsSummary } from "../savings-summary";
import { estimateCosts } from "../../lib/cost-engine";
import { decodeWorkload, estimateCookie } from "../../lib/workload-form";

export const metadata: Metadata = { title: "Savings estimate | TokenTrim" };

export default async function ResultsPage() {
  const workload = decodeWorkload((await cookies()).get(estimateCookie)?.value);
  if (!workload) redirect("/");
  const estimate = estimateCosts(workload);

  return (
    <main className="shell">
      <header className="pb-8">
        <Link className="brand" href="/">Meterline</Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Your savings estimate</h1>
        <p className="muted mt-3 break-words">{workload.useCase} · {workload.model}</p>
      </header>
      <SavingsSummary estimate={estimate} reportedSpend={estimate.reportedSpend} />
      <ShareForm />
      <LeadForm />
      <Link className="button button-secondary mt-6 inline-flex" href="/">Edit workload</Link>
    </main>
  );
}
