"use client";

import { useActionState, useState } from "react";
import { requestReport } from "../actions";

export function LeadForm() {
  const [email, setEmail] = useState("");
  const [status, submit, pending] = useActionState(requestReport, { message: "" });

  return (
    <section className="panel mt-5" aria-labelledby="email-report-heading">
      <h2 id="email-report-heading">Email this report</h2>
      <p className="muted mt-2">Enter your email to request a copy of your estimate.</p>
      <form action={submit} className="mt-4 space-y-4">
        <label className="field">
          Email address
          <input name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} />
        </label>
        <div hidden>
          <label>
            Leave this field empty
            <input name="companyWebsite" type="text" autoComplete="off" tabIndex={-1} />
          </label>
        </div>
        <button className="button" type="submit" disabled={pending}>{pending ? "Requesting…" : "Request email"}</button>
        <div role={status.error ? "alert" : "status"}>{status.message}</div>
      </form>
    </section>
  );
}
