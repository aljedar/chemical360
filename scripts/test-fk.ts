const { prisma } = require('../src/lib/prisma');
const { createManualInvoice } = require('../src/app/actions/invoice');

async function main() {
  console.log("Testing createManualInvoice...");
  try {
    // 1. Create client
    const client = await prisma.client.create({
      data: { name: "AUTOTEST-CLIENT-FK", clientCode: "12059999" }
    });
    console.log("Created client:", client.id);

    // 2. Create enquiry
    const enquiry = await prisma.enquiry.create({
      data: {
        clientId: client.id,
        enquiryNumber: "AUTOTEST-ENQ-FK",
        status: "APPROVED"
      }
    });

    // 3. Create quotation
    const quotation = await prisma.quotation.create({
      data: {
        enquiryId: enquiry.id,
        quotationNumber: "AUTOTEST-QT-FK",
        status: "APPROVED",
        clientResponse: "APPROVED",
        finalStatus: "APPROVED"
      }
    });

    // 4. Create job order
    const jobOrder = await prisma.jobOrder.create({
      data: {
        jobOrderNumber: "AUTOTEST-JO-FK",
        clientId: client.id,
        quotationId: quotation.id,
        status: "IN_PROGRESS",
        totalPrice: 20000,
        totalCost: 12000
      }
    });

    // 5. Create item master
    const itemMaster = await prisma.itemMaster.create({
      data: {
        itemCode: "AUTOTEST-ITEM-FK",
        totalCost: 600,
        sellingPrice: 1000,
        description: "Test Item"
      }
    });

    // 6. Create job order item
    const jobOrderItem = await prisma.jobOrderItem.create({
      data: {
        jobOrderId: jobOrder.id,
        itemMasterId: itemMaster.id,
        quantity: 20,
        unitPrice: 1000,
        totalPrice: 20000
      }
    });

    // 7. Create invoice using createManualInvoice (which internally triggers generateInvoiceJournalEntry)
    const invoice = await createManualInvoice({
      jobOrderId: jobOrder.id,
      amount: 21000,
      vatAmount: 1000,
      status: "ISSUED",
      clientName: client.name,
      items: [
        {
          jobOrderItemId: jobOrderItem.id,
          description: "Test Item",
          unit: "PCS",
          unitPrice: 1000,
          quantity: 20,
          total: 20000
        }
      ]
    });
    console.log("Created invoice using createManualInvoice:", invoice.id);

    // Look up entry
    const entry = await prisma.journalEntry.findFirst({
      where: { reference: invoice.invoiceNumber }
    });
    console.log("Found journal entry:", entry?.id);

    // Cleanup
    if (entry) {
      await prisma.journalLine.deleteMany({ where: { journalEntryId: entry.id } });
      await prisma.journalEntry.delete({ where: { id: entry.id } });
    }
    await prisma.invoiceItem.deleteMany({ where: { invoiceId: invoice.id } });
    await prisma.invoice.delete({ where: { id: invoice.id } });
    await prisma.jobOrderItem.deleteMany({ where: { jobOrderId: jobOrder.id } });
    await prisma.itemMaster.delete({ where: { id: itemMaster.id } });
    await prisma.jobOrder.delete({ where: { id: jobOrder.id } });
    await prisma.quotation.delete({ where: { id: quotation.id } });
    await prisma.enquiry.delete({ where: { id: enquiry.id } });
    await prisma.client.delete({ where: { id: client.id } });
    console.log("Cleanup finished. Test passed!");
  } catch (err) {
    console.error("Test failed:", err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
