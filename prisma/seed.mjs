import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();
const services = [[1,[1],[2,3,4]],[2,[5],[6,7,8]],[3,[1,4],[2,3,5,6,7,8]]];
for (const [id, mandatory, pool] of services)
  await db.service.upsert({ where:{id}, update:{}, create:{id, name:`Service ${id}`, mandatory, pool} });
for (let id = 1; id <= 8; id++) {
  const connect = [{id: id <= 4 ? 1 : 2}, {id: 3}];
  await db.provider.upsert({ where:{id}, update:{}, create:{id, name:`Provider ${id}`, services:{connect}} });
}
await db.$disconnect();
