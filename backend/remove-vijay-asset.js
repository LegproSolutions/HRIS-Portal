const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Find the asset
  const asset = await prisma.asset.findFirst({
    where: { assetTag: 'AST-VP-001' }
  });

  if (asset) {
    // Delete assignments first
    await prisma.assetAssignment.deleteMany({
      where: { assetId: asset.id }
    });

    // Delete the asset itself
    await prisma.asset.delete({
      where: { id: asset.id }
    });
    
    console.log("Deleted the example MacBook Pro asset assigned to Vijay.");
  } else {
    console.log("Asset not found.");
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
