const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Unassigned employees (no department)
  const unassigned = await prisma.employee.findMany({
    where: { departmentId: null },
    select: { displayName: true, email: true, status: true, designation: { select: { name: true } }, client: { select: { clientName: true } } }
  });

  // Operations employees
  const operations = await prisma.employee.findMany({
    where: { department: { name: 'Operations' } },
    select: { displayName: true, email: true, status: true, designation: { select: { name: true } }, client: { select: { clientName: true } } }
  });

  console.log(`\n=== UNASSIGNED (${unassigned.length}) ===`);
  unassigned.forEach((e, i) => console.log(`  ${i+1}. ${e.displayName || 'N/A'} | ${e.designation?.name || 'N/A'} | ${e.client?.clientName || 'Internal'} | ${e.status}`));

  console.log(`\n=== OPERATIONS (${operations.length}) ===`);
  operations.forEach((e, i) => console.log(`  ${i+1}. ${e.displayName || 'N/A'} | ${e.designation?.name || 'N/A'} | ${e.client?.clientName || 'Internal'} | ${e.status}`));
}

main().catch(console.error).finally(() => prisma.$disconnect());
