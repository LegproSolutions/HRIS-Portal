import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = 'nikhilpandey7223@gmail.com';

  // 1. Find employee
  const employee = await prisma.employee.findFirst({ where: { email } });
  if (employee) {
    // Delete profile
    await prisma.employeeProfile.deleteMany({ where: { employeeId: employee.id } });
    
    // Delete onboarding applications and their sections
    const onboardingApps = await prisma.onboardingApplication.findMany({ where: { email } });
    for (const app of onboardingApps) {
      await prisma.onboardingSection.deleteMany({ where: { applicationId: app.id } });
    }
    await prisma.onboardingApplication.deleteMany({ where: { email } });

    // Delete user roles and companion users
    const companionUsers = await prisma.user.findMany({ where: { employeeId: employee.id } });
    for (const user of companionUsers) {
      await prisma.userRole.deleteMany({ where: { userId: user.id } });
      await prisma.user.delete({ where: { id: user.id } });
    }

    // Delete employee
    await prisma.employee.delete({ where: { id: employee.id } });
    console.log(`Deleted employee and companion records for: ${email}`);
  }

  // 2. Also ensure any generic User record with this email is deleted
  const orphanUsers = await prisma.user.findMany({ where: { email } });
  for (const user of orphanUsers) {
    await prisma.userRole.deleteMany({ where: { userId: user.id } });
    await prisma.user.delete({ where: { id: user.id } });
    console.log(`Deleted user: ${email}`);
  }

  // 3. Reset OfferLetterRecord status to ACCEPTED
  const updatedLetters = await prisma.offerLetterRecord.updateMany({
    where: { candidateEmail: email, status: 'EMPLOYEE_CREATED' },
    data: {
      status: 'ACCEPTED'
    }
  });
  console.log(`Reset status to ACCEPTED for ${updatedLetters.count} offer letters.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
