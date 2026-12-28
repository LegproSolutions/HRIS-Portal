const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.onboardingApplication.findMany().then(docs => {
  console.log(JSON.stringify(docs, null, 2));
  prisma.$disconnect();
});
