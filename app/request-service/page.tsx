"use client";
import { useState } from "react";
export default function Page() {
  const [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; setBusy(true);
    try {
      const r = await fetch("/api/leads", { method:"POST", body:JSON.stringify(Object.fromEntries(new FormData(form))) });
      const d = await r.json();
      setMsg(r.ok ? "Enquiry submitted." : d.error); if (r.ok) form.reset();
    } catch { setMsg("Could not submit. Please try again."); }
    setBusy(false);
  }
  return <><h1>Request a service</h1><form onSubmit={submit}>
    <input name="name" placeholder="Your name" required minLength={2} />
    <input name="mobile" placeholder="10-digit mobile number" required pattern="[6-9][0-9]{9}" />
    <input name="city" placeholder="City" required minLength={2} />
    <select name="serviceId"><option value="1">Service 1</option><option value="2">Service 2</option><option value="3">Service 3</option></select>
    <textarea name="description" placeholder="Describe your requirement" required minLength={5} />
    <button disabled={busy}>Submit enquiry</button></form><p role="status">{msg}</p></>;
}
