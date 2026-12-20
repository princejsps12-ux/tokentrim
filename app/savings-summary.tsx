import { leverLabels, SAVINGS_BASIS_NOTE, usd, type ReportFigures } from "../lib/report-display";

export function SavingsSummary({ estimate, reportedSpend }: { estimate: ReportFigures; reportedSpend?: number }) {
  const percent = estimate.baselineCost ? (estimate.totalSavings / estimate.baselineCost) * 100 : 0;
  const largest = Math.max(...estimate.levers.map(({ savings }) => savings));
  return (
    <>
      <section className="panel mb-5" aria-labelledby="overview">
        <h2 id="overview">Monthly cost</h2>
        <dl className="mt-5 grid gap-5 sm:grid-cols-3">
          <div><dt className="muted">List-price baseline</dt><dd className="mt-1 break-words text-2xl font-bold">{usd(estimate.baselineCost)}</dd></div>
          <div><dt className="muted">Optimized estimate</dt><dd className="mt-1 break-words text-2xl font-bold">{usd(estimate.optimizedCost)}</dd></div>
          <div>
            <dt className="muted">Potential savings</dt>
            <dd className="mt-1 break-words text-2xl font-bold text-emerald-900">{usd(estimate.totalSavings)}</dd>
            <dd className="muted">{percent.toFixed(1)}% of baseline</dd>
            <dd className="muted text-sm">{SAVINGS_BASIS_NOTE}</dd>
          </div>
        </dl>
        {reportedSpend !== undefined && <p className="muted mt-5 text-sm">Reported spend {usd(reportedSpend)} per month. Savings are measured from the list-price baseline.</p>}
        <p className="muted mt-1 text-sm">Modeled primary model <strong>{estimate.primaryModel}</strong>{estimate.routedModel && <> · routed model <strong>{estimate.routedModel}</strong></>}</p>
      </section>
      <figure className="panel" aria-labelledby="chart-title">
        <figcaption>
          <h2 id="chart-title">Savings by lever</h2>
          <p className="muted mt-2 text-sm">Estimated additional savings in USD per month, in the order applied.</p>
        </figcaption>
        <ul className="mt-6 space-y-4">
          {estimate.levers.map(({ id, savings }) => (
            <li key={id}>
              <div className="mb-1 flex flex-wrap justify-between gap-2">
                <span>{leverLabels[id]}</span>
                <span className="font-semibold tabular-nums">{usd(savings)}</span>
              </div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-emerald-100">
                <div className="h-full rounded-full bg-emerald-800" style={{ width: `${largest > 0 ? 100 * savings / largest : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </figure>
    </>
  );
}
