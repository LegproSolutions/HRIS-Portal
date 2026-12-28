import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const apps = await prisma.onboardingApplication.findMany({
    orderBy: { updatedAt: 'desc' },
    take: 10,
    include: {
      client: true,
      sections: true,
      documents: true
    }
  });
  console.log("Recent Applications from DB:");
  console.log(JSON.stringify(apps.map(a => ({
    id: a.id,
    candidateName: a.candidateName,
    email: a.email,
    status: a.status,
    clientId: a.clientId,
    clientName: a?.client?.clientName,
    sections: a.sections.map(s => ({ type: s.sectionType, status: s.status }))
  })), null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
