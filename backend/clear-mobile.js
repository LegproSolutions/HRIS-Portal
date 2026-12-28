const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const result = await prisma.offerLetterRecord.updateMany({
    data: { candidateMobile: null }
  });
  console.log('Updated OfferLetterRecord:', result.count);
}
main().catch(console.error).finally(() => prisma.$disconnect());
