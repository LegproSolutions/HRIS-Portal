const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash('QVoiIBUp', 10);
  await prisma.user.updateMany({
    where: { email: 'nplove1245@gmail.com' },
    data: { passwordHash: hash }
  });
  console.log("Password updated successfully.");
}

main().catch(console.error).finally(() => prisma.$disconnect());
