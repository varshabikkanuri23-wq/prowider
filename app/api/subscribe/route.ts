import { db, isAdmin } from "../../../lib/core";
export async function POST(req: Request) {
  if (!isAdmin(req)) return Response.json({ error:"Unauthorized" }, { status:401 });
  const { providerId } = await req.json();
  if (!(await db.provider.findUnique({ where:{id:Number(providerId) || 0} }))) return Response.json({ error:"Unknown provider" }, { status:404 });
  return Response.json(await db.payment.create({ data:{providerId:Number(providerId)} }), { status:201 });
}
