const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const emp = await prisma.employee.findFirst({
    where: { email: 'nikhilpandey7223@gmail.com' }
  });
  
  if (emp) {
    const updatedEmp = await prisma.employee.update({
      where: { id: emp.id },
      data: {
        joinDate: new Date(Date.UTC(2026, 7, 1, 12, 0, 0))
      }
    });
    console.log('Updated new Employee Join Date to UTC noon:', updatedEmp.joinDate);
  } else {
    console.log('No employee found with email');
  }

  if (emp) {
    const profile = await prisma.employeeProfile.findFirst({
      where: { employeeId: emp.id }
    });
    console.log('Employee Profile found:', JSON.stringify(profile, null, 2));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
