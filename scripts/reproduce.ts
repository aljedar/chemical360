import { prisma } from "../src/lib/prisma";
import { createLedgerAccount } from "../src/app/actions/accounting";
import { createManualInvoice } from "../src/app/actions/invoice";

async function run() {
  console.log("--- START REPRODUCE ---");
  // 1. Resolve parent accounts for 1205 (Debtors) and 2205 (Creditors)
  const parent1205 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "1205" }
  });
  const parent2205 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "2205" }
  });
  if (!parent1205 || !parent2205) {
    throw new Error("Could not find parent ledger accounts for 1205 or 2205");
  }

  // Create Client
  const clientResult = await createLedgerAccount({
    name: "AUTOTEST-REPRO-CLIENT",
    type: "ASSET",
    parentId: parent1205.id,
    isActive: true
  });
  const client = await prisma.client.findFirstOrThrow({
    where: { name: "AUTOTEST-REPRO-CLIENT" }
  });

  const enquiry = await prisma.enquiry.create({
    data: {
      clientId: client.id,
      enquiryNumber: "AUTOTEST-REPRO-ENQ-01",
      status: "APPROVED"
    }
  });

  const quotation = await prisma.quotation.create({
    data: {
      enquiryId: enquiry.id,
      quotationNumber: "AUTOTEST-REPRO-QT-01",
      status: "APPROVED",
      clientResponse: "APPROVED",
      finalStatus: "APPROVED"
    }
  });

  const jobOrder = await prisma.jobOrder.create({
    data: {
      jobOrderNumber: "AUTOTEST-REPRO-JO-01",
      clientId: client.id,
      quotationId: quotation.id,
      status: "IN_PROGRESS",
      totalPrice: 20000,
      totalCost: 12000
    }
  });

  const itemMaster = await prisma.itemMaster.create({
    data: {
      itemCode: "AUTOTEST-REPRO-ITEM-01",
      totalCost: 600,
      sellingPrice: 1000,
      description: "Novo Cinemas Item Description"
    }
  });

  const jobOrderItem = await prisma.jobOrderItem.create({
    data: {
      jobOrderId: jobOrder.id,
      itemMasterId: itemMaster.id,
      quantity: 20,
      unitPrice: 1000,
      totalPrice: 20000
    }
  });

  console.log("Calling createManualInvoice...");
  const invoice = await createManualInvoice({
    jobOrderId: jobOrder.id,
    amount: 21000,
    vatAmount: 1000,
    status: "ISSUED",
    dueDate: new Date(),
    clientName: client.name,
    items: [
      {
        jobOrderItemId: jobOrderItem.id,
        description: "Novo Cinemas Item",
        unit: "PCS",
        unitPrice: 1000,
        quantity: 20,
        total: 20000
      }
    ]
  });

  console.log("Invoice created successfully:", invoice.id);
}

run()
  .catch(err => {
    console.error("REPRODUCE ERROR:", err);
  })
  .finally(async () => {
    console.log("Cleaning up repro data...");
    await prisma.customerTransaction.deleteMany({ where: { description: { contains: "REPRO" } } });
    await prisma.journalLine.deleteMany({ where: { description: { contains: "REPRO" } } });
    await prisma.journalEntry.deleteMany({ where: { description: { contains: "REPRO" } } });
    await prisma.invoiceItem.deleteMany({ where: { invoice: { clientName: "AUTOTEST-REPRO-CLIENT" } } });
    await prisma.invoice.deleteMany({ where: { clientName: "AUTOTEST-REPRO-CLIENT" } });
    await prisma.jobOrderItem.deleteMany({ where: { jobOrder: { jobOrderNumber: "AUTOTEST-REPRO-JO-01" } } });
    await prisma.jobOrder.deleteMany({ where: { jobOrderNumber: "AUTOTEST-REPRO-JO-01" } });
    await prisma.itemMaster.deleteMany({ where: { itemCode: "AUTOTEST-REPRO-ITEM-01" } });
    await prisma.quotation.deleteMany({ where: { quotationNumber: "AUTOTEST-REPRO-QT-01" } });
    await prisma.enquiry.deleteMany({ where: { enquiryNumber: "AUTOTEST-REPRO-ENQ-01" } });
    await prisma.client.deleteMany({ where: { name: "AUTOTEST-REPRO-CLIENT" } });
    await prisma.ledgerAccount.deleteMany({ where: { name: "AUTOTEST-REPRO-CLIENT" } });
  });
