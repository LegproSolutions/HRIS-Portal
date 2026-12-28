const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.employee.findFirst({ where: { firstName: { contains: 'Bundala' } } }).then(c => {
  console.log(JSON.stringify(c.customFields, null, 2));
  prisma.$disconnect();
});
