import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const configs = await prisma.clientFormConfig.findMany({
    where: { clientId: '8ebb4570-712e-496b-922f-c35b804862a1' }
  });
  console.log('CLIENT_CONFIG_START');
  console.log(JSON.stringify(configs, null, 2));
  console.log('CLIENT_CONFIG_END');
}
main().catch(console.error).finally(() => prisma.$disconnect());
