const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const emps = await prisma.employee.findMany({ 
    take: 10, 
    select: { displayName: true, status: true, clientId: true } 
  });
  console.log(emps);
}
main().catch(console.error).finally(() => prisma.$disconnect());
