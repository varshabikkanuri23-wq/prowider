"use client";
import { useEffect, useState } from "react";
export default function Page() {
  const [data, setData] = useState<any[]>([]), [q, setQ] = useState(""), [service, setService] = useState(""), [page, setPage] = useState(1);
  useEffect(() => {
    let live = true;
    const load = () => fetch("/api/dashboard?" + new URLSearchParams({ q, service, page:String(page) }))
      .then(r => r.json()).then(d => live && setData(d)).catch(() => {});
    load(); const t = setInterval(load, 3000);
    return () => { live = false; clearInterval(t); };
  }, [q, service, page]);
  const pages = Math.max(1, ...data.map(p => p.pages));
  return <><h1>Provider dashboard</h1>
    <input placeholder="Search leads" value={q} onChange={e => { setQ(e.target.value); setPage(1); }} />{" "}
    <select value={service} onChange={e => { setService(e.target.value); setPage(1); }}>
      <option value="">All services</option><option value="1">Service 1</option><option value="2">Service 2</option><option value="3">Service 3</option></select>{" "}
    <button disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
    <button disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button> Page {page} of {pages}
    <div className="grid">{data.map(p => <section key={p.id}>
      <h2>{p.name}{!p.active && " (inactive)"}</h2>
      <p>{p.services.map((s: any) => s.name).join(", ")}<br />Quota {p.quota}, total received {p.total}, remaining {p.remaining}</p>
      <ul>{p.leads.map(({ id, lead }: any) => <li key={id}><b>{lead.name}</b>, {lead.mobile}, {lead.city}, Service {lead.serviceId}<br />{lead.description}<br /><small>{new Date(lead.createdAt).toLocaleString()}</small></li>)}</ul>
      {!p.leads.length && <p>No leads to show.</p>}</section>)}</div></>;
}
