import { db, month } from "../../../lib/core";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const s = new URL(req.url).searchParams;
  const q = s.get("q") || "", service = Number(s.get("service")) || undefined;
  const page = Math.max(1, Number(s.get("page")) || 1);
  const where = { lead: { serviceId: service, OR: ["name","mobile","city","description"].map(f => ({ [f]: { contains:q, mode:"insensitive" as const } })) } };
  const providers = await db.provider.findMany({ orderBy:{id:"asc"}, include:{ services:true, _count:{select:{assignments:true}} } });
  return Response.json(await Promise.all(providers.map(async p => {
    const [leads, matches] = await Promise.all([
      db.assignment.findMany({ where:{...where, providerId:p.id}, include:{lead:true}, orderBy:{id:"desc"}, skip:(page-1)*5, take:5 }),
      db.assignment.count({ where:{...where, providerId:p.id} })]);
    return { ...p, total:p._count.assignments, remaining:p.quota - (p.month === month() ? p.used : 0), leads, pages:Math.max(1, Math.ceil(matches/5)) };
  })));
}
