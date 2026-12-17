import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadSharedResult } from "../../../lib/shared-results";
import { usd } from "../../../lib/report-display";
import { SavingsSummary } from "../../savings-summary";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const shared = await loadSharedResult(id);
  if (!shared) return { robots: { index: false, follow: false } };
  const title = "Shared savings estimate | TokenTrim";
  const description = `${usd(shared.estimate.totalSavings)} in estimated monthly savings on ${shared.model}.`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "website" },
  };
}

export default async function SharedEstimatePage({ params }: Props) {
  const { id } = await params;
  const shared = await loadSharedResult(id);
  if (!shared) notFound();

  return (
    <main className="shell">
      <header className="pb-8">
        <Link className="brand" href="/">Meterline</Link>
        <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">Shared savings estimate</h1>
        <p className="muted mt-3 break-words">Original model {shared.model}</p>
      </header>
      <SavingsSummary estimate={shared.estimate} />
      <Link className="button mt-6 inline-flex" href="/">Estimate your own savings</Link>
    </main>
  );
}
