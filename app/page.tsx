import { cookies } from "next/headers";
import { decodeWorkload, estimateCookie } from "../lib/workload-form";
import { WorkloadCalculator } from "./workload-calculator";

export default async function Home() {
  const saved = decodeWorkload((await cookies()).get(estimateCookie)?.value);
  return (
    <main className="shell">
      <header className="pb-8">
        <p className="brand">Meterline</p>
        <h1 className="mt-4 text-5xl font-bold tracking-tight sm:text-6xl">TokenTrim</h1>
        <p className="muted mt-4 max-w-lg text-lg">See what your LLM workload costs and where you could spend less.</p>
      </header>
      <WorkloadCalculator saved={saved} />
    </main>
  );
}
