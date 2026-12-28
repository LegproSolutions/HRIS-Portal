const { prisma } = require('./src/config/prisma');
const { SuperAdminService } = require('./src/services/superadmin.service');

const service = new SuperAdminService();

async function main() {
  console.log('--- STARTING USER DELETION VERIFICATION SCRIPT ---');

  // Find a user not linked to any employee
  // (Let's create one first to be safe, then delete it!)
  const org = await prisma.organization.findFirst();
  if (!org) {
    console.error('No organization found.');
    return;
  }

  const testEmail = 'unlinked_test_' + Date.now() + '@example.com';
  console.log(`Creating dummy user with email: ${testEmail}`);
  const dummyUser = await prisma.user.create({
    data: {
      organizationId: org.id,
      email: testEmail,
      passwordHash: 'dummyhash',
      status: 'ACTIVE'
    }
  });
  console.log(`Created user ID: ${dummyUser.id}`);

  // Test Case 1: Delete user not linked to any employee
  console.log('Case 1: Deleting user not linked to any employee...');
  await service.deleteUser(dummyUser.id);
  const deletedCheck = await prisma.user.findUnique({
    where: { id: dummyUser.id }
  });
  if (!deletedCheck) {
    console.log('✓ Success: User permanently deleted.');
  } else {
    console.log('✗ Failed: User record still exists.');
  }

  // Test Case 2: Delete user linked to an active employee
  console.log('Case 2: Trying to delete user linked to an active employee...');
  const activeUser = await prisma.user.findFirst({
    where: { employeeId: { not: null } }
  });

  if (activeUser) {
    console.log(`Found active user ID: ${activeUser.id} linked to employee ID: ${activeUser.employeeId}`);
    try {
      await service.deleteUser(activeUser.id);
      console.log('✗ Failed: User deletion was not blocked!');
    } catch (err) {
      console.log(`✓ Success: Blocked successfully. Error message: "${err.message}"`);
    }
  } else {
    console.log('No active user linked to an employee found to test Case 2.');
  }

  console.log('--- VERIFICATION SCRIPT COMPLETED ---');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
