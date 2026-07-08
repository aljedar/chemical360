import { prisma } from "../src/lib/prisma";
import { createManualInvoice } from "../src/app/actions/invoice";
import { createLedgerAccount } from "../src/app/actions/accounting";

async function cleanup() {
  console.log("Cleaning up TEST data...");
  await prisma.customerTransaction.deleteMany({ where: { description: { contains: "TEST" } } });
  await prisma.journalLine.deleteMany({ where: { description: { contains: "TEST" } } });
  await prisma.journalEntry.deleteMany({ where: { description: { contains: "TEST" } } });
  await prisma.invoiceItem.deleteMany({ where: { invoice: { invoiceNumber: { startsWith: "JSF-TINV-" } } } });
  await prisma.invoice.deleteMany({ where: { invoiceNumber: { startsWith: "JSF-TINV-" } } });
  await prisma.jobOrderItem.deleteMany({ where: { jobOrder: { jobOrderNumber: "TEST-NOVO-JO-01" } } });
  await prisma.jobOrder.deleteMany({ where: { jobOrderNumber: "TEST-NOVO-JO-01" } });
  await prisma.itemMaster.deleteMany({ where: { itemCode: "TEST-NOVO-ITEM-01" } });
  await prisma.quotation.deleteMany({ where: { quotationNumber: "TEST-NOVO-QT-01" } });
  await prisma.enquiry.deleteMany({ where: { enquiryNumber: "TEST-NOVO-ENQ-01" } });
  await prisma.client.deleteMany({ where: { name: "TEST-NOVO-CLIENT" } });
  await prisma.ledgerAccount.deleteMany({ where: { name: { startsWith: "TEST-NOVO-" } } });
}

async function test() {
  await cleanup();
  console.log("Starting test mirroring verify script...");
  
  // Find parent accounts
  const parent1205 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "1205" }
  });
  const parent2205 = await prisma.ledgerAccount.findFirst({
    where: { accountNumber: "2205" }
  });
  if (!parent1205 || !parent2205) throw new Error("No parent accounts");

  const clientResult = await createLedgerAccount({
    name: "TEST-NOVO-CLIENT",
    type: "ASSET",
    parentId: parent1205.id,
    isActive: true
  });
  const vendorResult = await createLedgerAccount({
    name: "TEST-NOVO-VENDOR",
    type: "LIABILITY",
    parentId: parent2205.id,
    isActive: true
  });

  const client = await prisma.client.findFirstOrThrow({ where: { name: "TEST-NOVO-CLIENT" } });
  
  const enquiry = await prisma.enquiry.create({
    data: {
      clientId: client.id,
      enquiryNumber: "TEST-NOVO-ENQ-01",
      status: "APPROVED"
    }
  });

  const quotation = await prisma.quotation.create({
    data: {
      enquiryId: enquiry.id,
      quotationNumber: "TEST-NOVO-QT-01",
      status: "APPROVED",
      clientResponse: "APPROVED",
      finalStatus: "APPROVED"
    }
  });

  const jobOrder = await prisma.jobOrder.create({
    data: {
      jobOrderNumber: "TEST-NOVO-JO-01",
      clientId: client.id,
      quotationId: quotation.id,
      status: "IN_PROGRESS",
      totalPrice: 20000,
      totalCost: 12000
    }
  });

  const itemMaster = await prisma.itemMaster.create({
    data: {
      itemCode: "TEST-NOVO-ITEM-01",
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

  console.log("Created JO and items, now calling createManualInvoice...");
  const invoice = await createManualInvoice({
    jobOrderId: jobOrder.id,
    amount: 21000, // subtotal 20000 + VAT 1000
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
  console.log("Manual invoice created successfully:", invoice.id);
}

test().catch(console.error).finally(async () => {
  await cleanup();
});
