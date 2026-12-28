const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cnhId = '47a09298-4343-4b47-b507-5aa84db37eae';
  const config = await prisma.clientFormConfig.findUnique({
    where: { clientId: cnhId }
  });
  console.log('Sections:', config.configJson.sections.map(s => ({ id: s.id, title: s.title })));
}

main().catch(console.error);
