import { prisma } from "../src/lib/prisma";

async function cleanupDuplicateCustomerTransactions() {
  console.log("=== CLEANING UP DUPLICATE CUSTOMER TRANSACTIONS ===");

  // Find all CustomerTransactions grouped by invoiceId, type, and clientId
  const allTxs = await prisma.customerTransaction.findMany({
    orderBy: { createdAt: "asc" }
  });

  const seenKeys = new Set<string>();
  const toDeleteIds: string[] = [];

  for (const tx of allTxs) {
    if (!tx.invoiceId) continue;
    // Create unique key for invoice + client + type
    const key = `${tx.clientId}_${tx.invoiceId}_${tx.type}`;
    if (seenKeys.has(key)) {
      toDeleteIds.push(tx.id);
    } else {
      seenKeys.add(key);
    }
  }

  console.log(`Found ${toDeleteIds.length} duplicate CustomerTransaction records to delete.`);

  if (toDeleteIds.length > 0) {
    const deleteResult = await prisma.customerTransaction.deleteMany({
      where: { id: { in: toDeleteIds } }
    });
    console.log(`Deleted ${deleteResult.count} duplicate records.`);
  }

  console.log("Cleanup complete!");
}

cleanupDuplicateCustomerTransactions()
  .then(() => process.exit(0))
  .catch(err => {
    console.error("Cleanup error:", err);
    process.exit(1);
  });
