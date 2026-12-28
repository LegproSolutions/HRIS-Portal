const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const emps = await prisma.employee.findMany({
    where: { status: 'ACTIVE' },
    select: {
      id: true,
      employeeCode: true,
      hrisEmployeeCode: true,
      displayName: true,
      email: true,
      status: true,
      employmentType: true,
      department: { select: { name: true } },
      designation: { select: { name: true } },
      client: { select: { clientName: true } },
      joinDate: true,
      createdAt: true
    },
    orderBy: { createdAt: 'asc' }
  });
  console.log('Total Active Employees:', emps.length);
  emps.forEach((e, i) => {
    console.log(`\n[${i+1}] ${e.displayName || 'N/A'}`);
    console.log(`   Code     : ${e.employeeCode || e.hrisEmployeeCode || 'N/A'}`);
    console.log(`   Email    : ${e.email || 'N/A'}`);
    console.log(`   Dept     : ${e.department?.name || 'N/A'}`);
    console.log(`   Desg     : ${e.designation?.name || 'N/A'}`);
    console.log(`   Type     : ${e.employmentType || 'N/A'}`);
    console.log(`   Client   : ${e.client?.clientName || 'Internal'}`);
    console.log(`   Join Date: ${e.joinDate ? new Date(e.joinDate).toLocaleDateString('en-IN') : 'N/A'}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
