import { createHmac, randomUUID } from "crypto";
import { db, allocate, notify, isAdmin } from "../../../lib/core";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (!isAdmin(req)) return Response.json({ error:"Wrong admin key" }, { status:401 });
  const { action, providerId = 1, count = 1 } = await req.json();
  const origin = new URL(req.url).origin;
  const send = async (url: string, body: string, headers = {}) => {
    const r = await fetch(origin + url, { method:"POST", body, headers });
    return { http:r.status, ...(await r.json()) };
  };
  if (action === "leads")
    return Response.json(await Promise.all(Array.from({ length:Math.min(count, 20) }, (_, i) => send("/api/leads", JSON.stringify({
      name:`Test ${i+1}`, mobile:"9" + String(Math.floor(Math.random()*1e9)).padStart(9,"0"),
      city:"Hyderabad", serviceId:1 + Math.floor(Math.random()*3), description:"Test enquiry" })))));
  if (["success","failed","duplicate","invalid"].includes(action)) {
    const pay = await db.payment.create({ data:{providerId:Number(providerId)} });
    const body = JSON.stringify({ eventId:randomUUID(), paymentId:pay.id, status: action === "failed" ? "failed" : "success" });
    const sig = action === "invalid" ? "bad" : createHmac("sha256", process.env.WEBHOOK_SECRET!).update(body).digest("hex");
    const hit = () => send("/api/webhook/payment-success", body, { "x-signature":sig });
    return Response.json(action === "duplicate" ? await Promise.all([hit(), hit(), hit()]) : await hit());
  }
  if (action === "retryLeads") {
    const list = await db.lead.findMany({ where:{status:"PENDING"}, orderBy:{id:"asc"} });
    const out = [];
    for (const l of list) out.push({ id:l.id, status:await allocate(l.id) });
    return Response.json(out);
  }
  if (action === "retryEmails") return Response.json({ retried:await notify() });
  if (action === "toggleEmail") {
    const value = (await db.setting.findUnique({ where:{key:"failEmail"} }))?.value === "on" ? "off" : "on";
    await db.setting.upsert({ where:{key:"failEmail"}, update:{value}, create:{key:"failEmail", value} });
    return Response.json({ emailFailure:value });
  }
  if (action === "toggleActive") {
    const p = await db.provider.findUniqueOrThrow({ where:{id:Number(providerId)} });
    return Response.json(await db.provider.update({ where:{id:p.id}, data:{active:!p.active} }));
  }
  return Response.json({
    providers: await db.provider.findMany({ orderBy:{id:"asc"} }),
    pendingLeads: await db.lead.findMany({ where:{status:"PENDING"} }),
    unsentEmails: await db.notification.findMany({ where:{status:{not:"SENT"}} }),
    paymentEvents: await db.webhookEvent.findMany({ orderBy:{createdAt:"desc"}, take:20 }) });
}
