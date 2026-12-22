import { PrismaClient, Prisma } from "@prisma/client";
const g = globalThis as any;
export const db: PrismaClient = g.db ?? (g.db = new PrismaClient());
export const month = () => new Date().toISOString().slice(0, 7); // UTC month
export const isDuplicate = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
export const isAdmin = (r: Request) => !!process.env.ADMIN_KEY && r.headers.get("x-admin-key") === process.env.ADMIN_KEY;
// One global lock serialises allocation and quota resets; released at commit/rollback.
export const locked = <T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) =>
  db.$transaction(async tx => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(1)`; return fn(tx); },
    { maxWait: 30000, timeout: 30000 });

export async function allocate(leadId: number) {
  const result = await locked(async tx => {
    const lead = await tx.lead.findUniqueOrThrow({ where:{id:leadId}, include:{service:true} });
    if (lead.status === "ASSIGNED") return "ASSIGNED";
    const { mandatory, pool, lastPicked } = lead.service;
    const m = month();
    const providers = await tx.provider.findMany();
    const ok = new Set(providers.filter(p => p.active && (p.month === m ? p.used : 0) < p.quota).map(p => p.id));
    const blocked = mandatory.filter(id => !ok.has(id));
    const order = [...pool.filter(id => id > lastPicked), ...pool.filter(id => id <= lastPicked)];
    const need = 3 - mandatory.length;
    const picked = order.filter(id => ok.has(id)).slice(0, need);
    if (blocked.length || picked.length < need) {
      const reason = blocked.length ? `Mandatory provider(s) ${blocked.join(", ")} inactive or out of quota` : "Not enough eligible providers in the pool";
      await tx.lead.update({ where:{id:leadId}, data:{reason} });
      return "PENDING";
    }
    for (const providerId of [...mandatory, ...picked]) {
      const p = providers.find(x => x.id === providerId)!;
      await tx.assignment.create({ data:{ leadId, providerId, notification:{create:{}} } });
      await tx.provider.update({ where:{id:providerId}, data:{ month:m, used: p.month === m ? p.used + 1 : 1 } });
    }
    await tx.service.update({ where:{id:lead.serviceId}, data:{lastPicked: picked[picked.length - 1]} });
    await tx.lead.update({ where:{id:leadId}, data:{status:"ASSIGNED", reason:null} });
    return "ASSIGNED";
  });
  await notify({ assignment:{leadId} }).catch(console.error);
  return result;
}

// Simulated email. Replace the body of the try block with a real mail service.
export async function notify(where: Prisma.NotificationWhereInput = {}) {
  const fail = (await db.setting.findUnique({ where:{key:"failEmail"} }))?.value === "on";
  const list = await db.notification.findMany({ where:{...where, status:{not:"SENT"}} });
  for (const n of list) {
    let error: string | null = null;
    try { if (fail) throw new Error("Simulated email failure"); }
    catch (e) { error = (e as Error).message; }
    await db.notification.updateMany({ where:{id:n.id, status:{not:"SENT"}},
      data:{ status: error ? "FAILED" : "SENT", error, attempts:{increment:1} } });
  }
  return list.length;
}
