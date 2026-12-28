const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const emp = await prisma.employee.findFirst({
    where: {
      OR: [
        { firstName: { contains: 'Vijay', mode: 'insensitive' } },
        { displayName: { contains: 'Vijay', mode: 'insensitive' } }
      ]
    }
  });
  
  if (!emp) {
    console.log("Vijay Pandey not found");
    return;
  }
  console.log("Found:", emp.id, emp.displayName || emp.firstName);
  
  // Create an asset
  const asset = await prisma.asset.create({
    data: {
      organizationId: emp.organizationId,
      assetTag: 'AST-VP-001',
      name: 'MacBook Pro M3 (Vijay)',
      category: 'LAPTOP',
      brand: 'Apple',
      model: 'MacBook Pro 14"',
      serialNumber: 'C02XV5ZQMD6N',
      status: 'AVAILABLE',
      condition: 'EXCELLENT',
      purchaseDate: new Date('2024-01-15'),
      purchasePrice: 155000.00,
      location: 'Noida Office',
      notes: 'Assigned for development work',
    }
  });
  console.log("Asset created:", asset.id);

  // Assign to Vijay
  const assignment = await prisma.assetAssignment.create({
    data: {
      organizationId: emp.organizationId,
      assetId: asset.id,
      employeeId: emp.id,
      notes: 'Initial assignment upon joining',
      isActive: true,
    }
  });

  // Update asset status
  await prisma.asset.update({
    where: { id: asset.id },
    data: { status: 'ASSIGNED' }
  });
  
  console.log("Asset successfully assigned to Vijay Pandey!");
}

main().catch(console.error).finally(() => prisma.$disconnect());
