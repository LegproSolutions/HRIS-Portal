const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const cnhId = '47a09298-4343-4b47-b507-5aa84db37eae';
  const config = await prisma.clientFormConfig.findUnique({
    where: { clientId: cnhId }
  });
  const personalFields = config.configJson.fields.filter(f => f.sectionId === 'PERSONAL');
  console.log('Personal fields:', personalFields.map(f => ({ key: f.key, label: f.label, order: f.order, enabled: f.enabled })));
}

main().catch(console.error);
