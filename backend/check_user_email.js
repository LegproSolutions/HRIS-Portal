const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    where: { email: 'nikhilpandey7223@gmail.com' },
    include: {
      userRoles: {
        include: {
          role: true
        }
      }
    }
  });
  console.log('Users found:', JSON.stringify(users, null, 2));
}

main().catch(console.error);
