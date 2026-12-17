"use client";

import { useActionState, useRef, useState, type FormEvent } from "react";
import { calculateEstimate } from "./actions";
import { MODEL_PRICES, type ModelId } from "../lib/pricing";
import type { Workload } from "../lib/workload";
import { INTAKE_FALLBACK, INTAKE_SUCCESS, MAX_DESCRIPTION_LENGTH } from "../lib/intake-copy";
import type { IntakeDraft, IntakeResponse } from "../lib/intake";

const providers = { openai: "OpenAI", groq: "Groq" } as const;
const modelIds = Object.keys(MODEL_PRICES) as ModelId[];
const usageFields = [
  ["monthlyInputTokens", "Monthly input tokens"],
  ["monthlyOutputTokens", "Monthly output tokens"],
  ["monthlyRequests", "Monthly requests"],
  ["currentMonthlySpend", "Current monthly spend (USD)"],
] as const;
const levers = [
  ["cachingEligible", "Repeated prompts can use caching"],
  ["batchEligible", "Some requests can run in a batch"],
  ["allowDowngrade", "A lower-cost model can handle the workload"],
  ["allowRouting", "A lower-cost model can handle some requests"],
  ["commitmentEligible", "Model a 20% committed-use discount"],
] as const;

function WorkloadForm({ draft, formRef }: {
  draft: IntakeDraft | Workload | null;
  formRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const selectedModel = draft?.model;
  const [provider, setProvider] = useState(draft?.provider ?? (selectedModel ? MODEL_PRICES[selectedModel].provider : ""));
  const [model, setModel] = useState(selectedModel ?? "");
  const [errors, submit, pending] = useActionState(calculateEstimate, []);
  const availableModels = modelIds.filter((id) => MODEL_PRICES[id].provider === provider);
  const [values, setValues] = useState(() => ({
    useCase: draft?.useCase ?? "",
    latency: draft?.latency ?? "",
    monthlyInputTokens: String(draft?.monthlyInputTokens ?? ""),
    monthlyOutputTokens: String(draft?.monthlyOutputTokens ?? ""),
    monthlyRequests: String(draft?.monthlyRequests ?? ""),
    currentMonthlySpend: String(draft?.currentMonthlySpend ?? ""),
  }));
  const [checked, setChecked] = useState(() => ({
    cachingEligible: draft?.cachingEligible ?? false,
    batchEligible: draft?.batchEligible ?? false,
    allowDowngrade: draft && "allowDowngrade" in draft ? draft.allowDowngrade : false,
    allowRouting: draft && "allowRouting" in draft ? draft.allowRouting : false,
    commitmentEligible: draft && "commitmentEligible" in draft ? draft.commitmentEligible : false,
  }));

  return (
    <section className="panel" aria-labelledby="manual-heading">
      <h2 id="manual-heading" tabIndex={-1} ref={formRef}>Workload details</h2>
      <p className="muted mt-2">Use monthly totals from your API dashboard. All fields above the savings options are required.</p>
      <form action={submit} className="mt-6 space-y-6" onSubmit={(event) => {
        if (pending) event.preventDefault();
      }}>
        <label className="field">
          Use case
          <input name="useCase" required maxLength={500} value={values.useCase} onChange={(event) => setValues({ ...values, useCase: event.target.value })} placeholder="e.g. Summarize support tickets" />
        </label>
        <div className="field-grid">
          <label className="field">
            Provider
            <select name="provider" required value={provider} onChange={(event) => {
              setProvider(event.target.value);
              setModel("");
            }}>
              <option value="">Choose a provider</option>
              {Object.entries(providers).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          <label className="field">
            Model
            <select name="model" required value={model} onChange={(event) => setModel(event.target.value as ModelId | "")}>
              <option value="">{provider ? "Choose a model" : "Choose a provider first"}</option>
              {availableModels.map((id) => <option key={id} value={id}>{id}</option>)}
            </select>
          </label>
          {usageFields.map(([id, label]) => (
            <label className="field" key={id}>
              {label}
              <input
                type="number"
                name={id}
                required
                min={0}
                max={id === "currentMonthlySpend" ? 1_000_000_000 : 1_000_000_000_000}
                step={id === "currentMonthlySpend" ? "any" : 1}
                value={values[id]}
                onChange={(event) => setValues({ ...values, [id]: event.target.value })}
              />
            </label>
          ))}
        </div>
        <label className="field">
          Latency requirement
          <select name="latency" required value={values.latency} onChange={(event) => setValues({ ...values, latency: event.target.value })}>
            <option value="">Choose a latency requirement</option>
            <option value="interactive">Interactive · respond immediately</option>
            <option value="flexible">Flexible · short delays are acceptable</option>
            <option value="offline">Offline · can wait a day or longer</option>
          </select>
        </label>
        <fieldset className="space-y-3">
          <legend className="mb-3 font-semibold">Savings options</legend>
          {levers.map(([id, label]) => (
            <label key={id} className="flex items-start gap-3">
              <input className="mt-1 size-4 shrink-0 accent-emerald-800" type="checkbox" name={id} checked={checked[id]} onChange={(event) => setChecked({ ...checked, [id]: event.target.checked })} />
              {label}
            </label>
          ))}
        </fieldset>
        {errors.length > 0 && (
          <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-red-900">
            <p className="font-semibold">Check these workload details</p>
            <ul className="ml-5 list-disc">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul>
          </div>
        )}
        <button className="button" type="submit" disabled={pending}>{pending ? "Calculating…" : "Calculate savings"}</button>
      </form>
    </section>
  );
}

export function WorkloadCalculator({ saved }: { saved: Workload | null }) {
  const [draft, setDraft] = useState<IntakeDraft | Workload | null>(saved);
  const [draftVersion, setDraftVersion] = useState(0);
  const [pending, setPending] = useState(false);
  const [notice, setNotice] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);

  async function fillFromDescription(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const description = new FormData(event.currentTarget).get("description");
    setPending(true);
    setNotice("");
    try {
      const response = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description }),
      });
      const result = await response.json() as IntakeResponse;
      if (result.ok) {
        setDraft(result.draft);
        setDraftVersion((version) => version + 1);
        setNotice(INTAKE_SUCCESS);
      } else {
        setNotice(result.message);
      }
    } catch {
      setNotice(INTAKE_FALLBACK);
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="panel" aria-labelledby="intake-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="intake-heading">Describe your workload</h2>
          <a href="#manual-heading" className="text-sm font-semibold text-emerald-900 underline underline-offset-4">Enter manually</a>
        </div>
        <p className="muted mt-2">Groq turns your description into a draft. Leave out API keys and customer data.</p>
        <form method="post" onSubmit={fillFromDescription} className="mt-5 space-y-4">
          <label className="field">
            Workload description
            <textarea
              name="description"
              rows={4}
              required
              maxLength={MAX_DESCRIPTION_LENGTH}
              placeholder="We summarize support tickets with GPT-5 mini. Each month: 20M input tokens, 3M output tokens, 8,000 requests, about $15."
            />
          </label>
          <button className="button button-secondary" type="submit" disabled={pending}>{pending ? "Reading workload…" : "Fill form with AI"}</button>
        </form>
        <div role="status" className={notice ? "mt-4 rounded-lg bg-emerald-50 p-3 text-emerald-950" : undefined}>
          {notice && <>{notice} <button type="button" className="font-semibold underline underline-offset-4" onClick={() => heading.current?.focus()}>Go to workload details</button></>}
        </div>
      </section>
      <WorkloadForm key={draftVersion} draft={draft} formRef={heading} />
    </div>
  );
}
