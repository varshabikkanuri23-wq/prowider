import { z } from "zod";
import { db, allocate, isDuplicate } from "../../../lib/core";
const schema = z.object({
  name: z.string().trim().min(2).max(80), mobile: z.string().regex(/^[6-9]\d{9}$/),
  city: z.string().trim().min(2).max(60), serviceId: z.coerce.number().int().min(1).max(3),
  description: z.string().trim().min(5).max(1000) });
export async function POST(req: Request) {
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return Response.json({ error:"Check these fields: " + p.error.issues.map(i => i.path[0]).join(", ") }, { status:400 });
  let lead;
  try { lead = await db.lead.create({ data: p.data as any }); }
  catch (e) {
    if (isDuplicate(e)) return Response.json({ error:"This number already has an enquiry for this service." }, { status:409 });
    throw e;
  }
  const status = await allocate(lead.id).catch(async e => {
    console.error(e);
    await db.lead.updateMany({ where:{id:lead.id, status:"PENDING"}, data:{reason:"Allocation error, retry"} });
    return "PENDING";
  });
  return Response.json({ id:lead.id, status }, { status:201 });
}
