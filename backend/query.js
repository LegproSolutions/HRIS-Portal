const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const emp = await prisma.employee.findUnique({
    where: { hrisEmployeeCode: 'LP0014' },
    include: { documents: true, profile: true }
  });

  if (!emp) {
    const emp2 = await prisma.employee.findFirst({
      where: { employeeCode: 'LP0014' },
      include: { documents: true, profile: true }
    });
    console.log(JSON.stringify(emp2, null, 2));
  } else {
    console.log(JSON.stringify(emp, null, 2));
  }
  await prisma.$disconnect();
}
main();
