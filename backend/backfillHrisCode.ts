import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting HRIS Employee Code backfill...');

  const employees: any[] = await prisma.$queryRaw`
    SELECT e.id, e."createdAt", e."clientId", c."clientCode"
    FROM employees e
    LEFT JOIN clients c ON e."clientId" = c.id
    WHERE e."hrisEmployeeCode" IS NULL
    ORDER BY e."createdAt" ASC
  `;

  console.log(`Found ${employees.length} employees without HRIS code.`);

  const legClients: any[] = await prisma.$queryRaw`
    SELECT id FROM clients WHERE "clientCode" = 'LEG001' LIMIT 1
  `;
  const legClientId = legClients.length > 0 ? legClients[0].id : null;

  for (const emp of employees) {
    const currentYear = new Date(emp.createdAt).getFullYear();
    let clientCode = 'LEG001';
    let targetClientId = legClientId;

    if (emp.clientId) {
      targetClientId = emp.clientId;
      if (emp.clientCode) {
        clientCode = emp.clientCode;
      }
    }

    let nextSeq = 1;
    if (targetClientId) {
      // Upsert sequence using raw SQL
      await prisma.$executeRaw`
        INSERT INTO hris_code_sequences ("id", "clientId", "year", "lastSeq")
        VALUES (gen_random_uuid(), ${targetClientId}::uuid, ${currentYear}, 1)
        ON CONFLICT ("clientId", "year") 
        DO UPDATE SET "lastSeq" = hris_code_sequences."lastSeq" + 1
      `;
      const seq: any[] = await prisma.$queryRaw`
        SELECT "lastSeq" FROM hris_code_sequences WHERE "clientId" = ${targetClientId}::uuid AND "year" = ${currentYear}
      `;
      nextSeq = seq[0].lastSeq;
    } else {
      // Internal without LEG001
      // For Postgres NULL in unique compound, just query it directly
      const seq: any[] = await prisma.$queryRaw`
        SELECT id, "lastSeq" FROM hris_code_sequences WHERE "clientId" IS NULL AND "year" = ${currentYear}
      `;
      if (seq.length > 0) {
        nextSeq = seq[0].lastSeq + 1;
        await prisma.$executeRaw`UPDATE hris_code_sequences SET "lastSeq" = ${nextSeq} WHERE id = ${seq[0].id}::uuid`;
      } else {
        await prisma.$executeRaw`
          INSERT INTO hris_code_sequences ("id", "clientId", "year", "lastSeq")
          VALUES (gen_random_uuid(), NULL, ${currentYear}, 1)
        `;
      }
    }

    const seqStr = String(nextSeq).padStart(5, '0');
    const hrisCode = `${clientCode}-${currentYear}-${seqStr}`;

    await prisma.$executeRaw`
      UPDATE employees SET "hrisEmployeeCode" = ${hrisCode} WHERE id = ${emp.id}::uuid
    `;

    console.log(`Updated Employee ${emp.id} -> ${hrisCode}`);
  }

  console.log('Backfill completed successfully.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
