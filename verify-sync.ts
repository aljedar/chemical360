import { prisma } from "./src/lib/prisma";
import { createLedgerAccount } from "./src/app/actions/accounting";

async function main() {
  console.log("=== STARTING CRM & CHART OF ACCOUNTS SYNC VERIFICATION ===");

  // 1. Prepare/ensure parents exist
  let debtorParent = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "1205" }
  });
  if (!debtorParent) {
    console.log("Creating default Debtors parent (1205)...");
    debtorParent = await prisma.ledgerAccount.create({
      data: {
        accountNumber: "1205",
        name: "DEBTORS",
        type: "ASSET",
        subType: "CURRENT_ASSET"
      }
    });
  }

  let creditorParent = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "2205" }
  });
  if (!creditorParent) {
    console.log("Creating default Creditors parent (2205)...");
    creditorParent = await prisma.ledgerAccount.create({
      data: {
        accountNumber: "2205",
        name: "CREDITORS",
        type: "LIABILITY",
        subType: "CURRENT_LIABILITY"
      }
    });
  }

  // Generate unique email to avoid clashes
  const suffix = Date.now();
  const debtorEmail = `debtor_${suffix}@test.com`;
  const creditorEmail = `creditor_${suffix}@test.com`;

  // --- TEST 1: Debtors Sync ---
  console.log("\n--- TEST 1: Debtors Sync ---");
  const debtorName = `Test Debtor Client ${suffix}`;
  const res1 = await createLedgerAccount({
    name: debtorName,
    type: "ASSET",
    parentId: debtorParent.id,
    email: debtorEmail,
    phone: "+971501111111",
    address: "Debtor Lane, Dubai"
  });

  if (!res1.success || !res1.account) {
    throw new Error(`Failed to create Debtors ledger account: ${res1.error}`);
  }
  console.log(`Created ledger account: ${res1.account.accountNumber} - ${res1.account.name}`);

  // Fetch client from database
  const client = await prisma.client.findUnique({
    where: { clientCode: res1.account.accountNumber }
  });

  if (!client) {
    throw new Error("Corresponding Client record was not created!");
  }
  console.log("Found corresponding Client record:");
  console.log(`  Name: ${client.name}`);
  console.log(`  Code: ${client.clientCode}`);
  console.log(`  Email: ${client.email}`);
  console.log(`  Phone: ${client.phone}`);
  console.log(`  Address: ${client.address}`);

  if (client.name !== debtorName || client.email !== debtorEmail || client.phone !== "+971501111111" || client.address !== "Debtor Lane, Dubai") {
    throw new Error("Client details mismatch!");
  }
  console.log("TEST 1 PASSED!");

  // --- TEST 2: Creditors Sync ---
  console.log("\n--- TEST 2: Creditors Sync ---");
  const creditorName = `Test Creditor Supplier ${suffix}`;
  const res2 = await createLedgerAccount({
    name: creditorName,
    type: "LIABILITY",
    parentId: creditorParent.id,
    email: creditorEmail,
    phone: "+971502222222",
    address: "Creditor Street, Sharjah"
  });

  if (!res2.success || !res2.account) {
    throw new Error(`Failed to create Creditors ledger account: ${res2.error}`);
  }
  console.log(`Created ledger account: ${res2.account.accountNumber} - ${res2.account.name}`);

  // Fetch supplier from database
  const supplier = await prisma.supplier.findUnique({
    where: { supplierCode: res2.account.accountNumber }
  });

  if (!supplier) {
    throw new Error("Corresponding Supplier record was not created!");
  }
  console.log("Found corresponding Supplier record:");
  console.log(`  Name: ${supplier.name}`);
  console.log(`  Code: ${supplier.supplierCode}`);
  console.log(`  Status: ${supplier.status}`);
  console.log(`  Email: ${supplier.email}`);
  console.log(`  Phone: ${supplier.phone}`);
  console.log(`  Address: ${supplier.address}`);

  if (supplier.name !== creditorName || supplier.email !== creditorEmail || supplier.phone !== "+971502222222" || supplier.address !== "Creditor Street, Sharjah" || supplier.status !== "APPROVED") {
    throw new Error("Supplier details mismatch!");
  }
  console.log("TEST 2 PASSED!");

  // --- TEST 3: Transaction Safety (Rollback) ---
  console.log("\n--- TEST 3: Transaction Safety (Rollback) ---");
  // Try to create an account with the SAME email as Test 1 client (email is unique on Client)
  const duplicateName = `Duplicate Debtor ${suffix}`;
  const res3 = await createLedgerAccount({
    name: duplicateName,
    type: "ASSET",
    parentId: debtorParent.id,
    email: debtorEmail, // Duplicate!
    phone: "+971503333333",
    address: "Nowhere"
  });

  if (res3.success) {
    throw new Error("Expected createLedgerAccount to fail due to duplicate client email, but it succeeded!");
  }
  console.log(`Expected failure occurred successfully: ${res3.error}`);

  // Ensure no ledger account was created for duplicateName, and the incremented code is not registered
  const failedAccount = await prisma.ledgerAccount.findFirst({
    where: { name: duplicateName }
  });
  if (failedAccount) {
    throw new Error("Ledger account was created despite transaction failure! Rollback failed.");
  }
  console.log("No ledger account was created for duplicate. Rollback confirmed!");
  console.log("TEST 3 PASSED!");

  console.log("\n=== ALL TESTS PASSED SUCCESSFULLY! ===");
}

main()
  .catch((err) => {
    console.error("Verification failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
