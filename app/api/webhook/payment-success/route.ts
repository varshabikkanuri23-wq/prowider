import { createHmac, timingSafeEqual } from "crypto";
import { locked, month, isDuplicate } from "../../../../lib/core";
export async function POST(req: Request) {
  const raw = await req.text();
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return Response.json({ error:"Webhook secret not set" }, { status:500 });
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(req.headers.get("x-signature") || "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return Response.json({ error:"Invalid signature" }, { status:401 });
  const { eventId, paymentId, status } = JSON.parse(raw);
  if (!eventId || !paymentId || !["success","failed"].includes(status)) return Response.json({ error:"Bad payload" }, { status:400 });
  try {
    return await locked(async tx => {
      const pay = await tx.payment.findUnique({ where:{id:paymentId} });
      if (!pay) return Response.json({ error:"Unknown payment" }, { status:404 });
      await tx.webhookEvent.create({ data:{eventId, paymentId, status} });
      if (pay.status !== "PENDING") return Response.json({ message:"Payment already processed, no change" });
      await tx.payment.update({ where:{id:paymentId}, data:{status: status === "success" ? "SUCCESS" : "FAILED"} });
      if (status === "success")
        await tx.provider.update({ where:{id:pay.providerId}, data:{subscribed:true, quota:10, used:0, month:month()} });
      return Response.json({ message:`Payment ${status} recorded` });
    });
  } catch (e) {
    if (isDuplicate(e)) return Response.json({ message:"Duplicate event ignored" });
    throw e;
  }
}
