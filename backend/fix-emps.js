const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
async function main() {
  const emps = await prisma.employee.findMany({ 
    where: { OR: [{ workLocation: '' }, { workLocation: null }] },
    include: { client: true }
  });
  
  let updated = 0;
  for (const emp of emps) {
    if (emp.client && emp.client.units && emp.client.units.length > 0) {
      await prisma.employee.update({
        where: { id: emp.id },
        data: { workLocation: emp.client.units[0] }
      });
      updated++;
    } else {
      await prisma.employee.update({
        where: { id: emp.id },
        data: { workLocation: 'Head Office - Delhi' }
      });
      updated++;
    }
  }
  console.log('Updated ' + updated + ' employees');
}
main().catch(console.error).finally(() => prisma.$disconnect());
