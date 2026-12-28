import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const emailsToDelete = [
  'nikhilpandey7223@gmail.com',
  'np414873@gmail.com'
];

async function main() {
  console.log('Finding employees to delete...');
  const employees = await prisma.employee.findMany({
    where: {
      email: {
        in: emailsToDelete,
      },
    },
  });

  const employeeIds = employees.map(e => e.id);
  console.log(`Found ${employees.length} employees:`, employees.map(e => `${e.displayName} (${e.email})`));

  if (employeeIds.length === 0) {
    console.log('No employees found to delete.');
    return;
  }

  // Find users companion to these employees
  const users = await prisma.user.findMany({
    where: {
      employeeId: {
        in: employeeIds,
      },
    },
  });
  const userIds = users.map(u => u.id);

  console.log(`Deleting data for ${employeeIds.length} employees...`);

  await prisma.$transaction([
    // Delete UserRoles
    prisma.userRole.deleteMany({
      where: {
        userId: {
          in: userIds,
        },
      },
    }),
    // Delete Users
    prisma.user.deleteMany({
      where: {
        id: {
          in: userIds,
        },
      },
    }),
    // Delete EmployeeProfiles
    prisma.employeeProfile.deleteMany({
      where: {
        employeeId: {
          in: employeeIds,
        },
      },
    }),
    // Delete Employees
    prisma.employee.deleteMany({
      where: {
        id: {
          in: employeeIds,
        },
      },
    }),
  ]);

  console.log('Successfully deleted all requested test employees and their companion user accounts!');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
