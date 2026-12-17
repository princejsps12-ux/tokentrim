"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { shareEstimate } from "../actions";

export function ShareForm() {
  const [state, publish, pending] = useActionState(shareEstimate, { path: "", error: "" });
  const [copyStatus, setCopyStatus] = useState("");

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(new URL(state.path, window.location.origin).href);
      setCopyStatus("Link copied.");
    } catch {
      setCopyStatus("Open the shared estimate and copy the URL from your address bar.");
    }
  }

  return (
    <section className="panel mt-5" aria-labelledby="share-heading">
      <h2 id="share-heading">Share this estimate</h2>
      <p className="muted mt-2">Anyone with the link can see the model and estimated savings. Your workload description, reported spend, and email stay private.</p>
      {state.path ? (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Link className="button button-secondary inline-flex" href={state.path}>Open shared estimate</Link>
          <button className="button" type="button" onClick={copyLink}>Copy link</button>
          <p role="status" className="w-full">{copyStatus || "Share link ready."}</p>
        </div>
      ) : (
        <form action={publish} className="mt-4">
          <button className="button" type="submit" disabled={pending}>{pending ? "Creating link…" : "Create share link"}</button>
          {state.error && <p role="alert" className="mt-3 text-red-900">{state.error}</p>}
        </form>
      )}
    </section>
  );
}
