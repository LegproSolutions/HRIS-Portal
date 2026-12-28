import { prisma } from './src/config/prisma';

const emails = [
  'np414873@gmail.com',
  'nikhilpandey1071245@gmail.com',
  'nikhilpandey1245@gmail.com'
];

async function main() {
  console.log('--- STARTING CLEANUP SCRIPT FOR SPECIFIC EMAILS ---');

  for (const email of emails) {
    console.log(`\nProcessing email: ${email}`);

    // 1. Find users
    const users = await prisma.user.findMany({
      where: { email }
    });

    // 2. Find employees by email or linked via user
    const employees = await prisma.employee.findMany({
      where: {
        OR: [
          { email },
          { id: { in: users.map(u => u.employeeId).filter((id): id is string => !!id) } }
        ]
      }
    });

    console.log(`Found ${users.length} user records and ${employees.length} employee records.`);

    // Start transaction to clean up all related records
    await prisma.$transaction(async (tx) => {
      // Clean up records for each employee found
      for (const emp of employees) {
        const employeeId = emp.id;
        console.log(`Cleaning up child records for Employee ID: ${employeeId} (${emp.displayName})`);

        await tx.attendance.deleteMany({ where: { employeeId } });
        await tx.timesheet.deleteMany({ where: { employeeId } });
        await tx.leaveRequest.deleteMany({ where: { employeeId } });
        await tx.leaveBalance.deleteMany({ where: { employeeId } });
        await tx.bankAccount.deleteMany({ where: { employeeId } });
        await tx.emergencyContact.deleteMany({ where: { employeeId } });
        await tx.employeeDocument.deleteMany({ where: { employeeId } });
        await tx.employeeProfile.deleteMany({ where: { employeeId } });
        await tx.assetAssignment.deleteMany({ where: { employeeId } });
      }

      // Also clean up onboarding/candidate/application records by email
      await tx.candidate.deleteMany({ where: { email } });
      await tx.onboardingApplication.deleteMany({ where: { email } });

      // Clean up user roles
      for (const u of users) {
        console.log(`Deleting roles for User ID: ${u.id}`);
        await tx.userRole.deleteMany({ where: { userId: u.id } });
      }

      // Delete users
      if (users.length > 0) {
        console.log(`Deleting ${users.length} user records...`);
        await tx.user.deleteMany({
          where: { id: { in: users.map(u => u.id) } }
        });
      }

      // Delete employees
      if (employees.length > 0) {
        console.log(`Deleting ${employees.length} employee records...`);
        await tx.employee.deleteMany({
          where: { id: { in: employees.map(e => e.id) } }
        });
      }
    });

    console.log(`Completed cleanup for: ${email}`);
  }

  console.log('\n--- CLEANUP COMPLETED SUCCESSFULLY ---');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
