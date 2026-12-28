const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { email: 'nplove1245@gmail.com' },
  });
  console.log('Count:', users.length);
  for (const u of users) {
    console.log(u.id, u.passwordHash);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
