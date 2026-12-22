"use client";
import { useState } from "react";
const actions: [string, string, number?][] = [["Generate a test lead","leads",1],["Generate 10 leads","leads",10],["Generate 20 leads","leads",20],
  ["Successful payment","success"],["Failed payment","failed"],["Duplicate webhook","duplicate"],["Invalid signature","invalid"],
  ["View quotas and pending","view"],["Retry pending leads","retryLeads"],["Retry notifications","retryEmails"],["Toggle email failure","toggleEmail"],["Toggle provider active","toggleActive"]];
export default function Page() {
  const [key, setKey] = useState(""), [providerId, setId] = useState("1"), [out, setOut] = useState(""), [busy, setBusy] = useState(false);
  async function run(action: string, count?: number) {
    setBusy(true); setOut("Working...");
    try {
      const r = await fetch("/api/test", { method:"POST", headers:{"x-admin-key":key}, body:JSON.stringify({ action, count, providerId }) });
      setOut(JSON.stringify(await r.json(), null, 2));
    } catch { setOut("Request failed. Check the server logs."); }
    setBusy(false);
  }
  return <><h1>Test tools</h1>
    <input type="password" placeholder="Admin key" value={key} onChange={e => setKey(e.target.value)} />{" "}
    <label>Provider <select value={providerId} onChange={e => setId(e.target.value)}>{[1,2,3,4,5,6,7,8].map(n => <option key={n}>{n}</option>)}</select></label>
    <div>{actions.map(([label, a, c]) => <button key={label} disabled={busy} onClick={() => run(a, c)}>{label}</button>)}</div><pre>{out}</pre></>;
}
