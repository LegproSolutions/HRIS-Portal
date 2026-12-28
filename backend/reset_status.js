const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const { sendOfferLetterEmail } = require('./dist/utils/email'); // after build, but wait, src/utils/email is ts. We can write a JS script that imports nodemailer and does it, or use ts-node to run ts file.
// Let's use ts-node or just query and update the db status back to 'GENERATED' so the user can test the "Send" flow in the UI.
async function main() {
  const records = await prisma.offerLetterRecord.findMany({
    where: { candidateEmail: 'nikhilpandey7223@gmail.com' }
  });
  console.log('Found records:', records);
  for (const r of records) {
    if (r.status === 'SENT') {
      await prisma.offerLetterRecord.update({
        where: { id: r.id },
        data: { status: 'GENERATED' }
      });
      console.log(`Updated status of record ${r.id} for ${r.candidateName} back to GENERATED`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
