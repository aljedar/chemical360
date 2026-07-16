import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function run() {
  const q = await prisma.quotation.findFirst({ where: { status: "DRAFT" }, include: { quotationItems: true } });
  if (!q) {
    console.log("No draft quotation found.");
    return;
  }
  console.log("Found draft:", q.id);

  try {
    await prisma.$transaction(async (tx) => {
      // Simulate edit in-place
      const updatedQuote = await tx.quotation.update({
        where: { id: q.id },
        data: {
          enquiryId: q.enquiryId,
          status: "DRAFT",
          updatedAt: new Date(),
        }
      });
      console.log("Quotation updated.");
      
      await tx.quotationItem.deleteMany({ where: { quotationId: q.id } });
      console.log("Deleted old items.");

      await tx.quotationItem.createMany({
        data: q.quotationItems.map(item => ({
          quotationId: q.id,
          itemCode: item.itemCode,
          name: item.name,
          qty: item.qty,
          unit: item.unit || "PCS",
          unitPrice: item.unitPrice
        }))
      });
      console.log("Created new items.");

      await tx.auditLog.create({
        data: {
          entityType: "QUOTATION",
          entityId: q.id,
          action: "EDIT_DRAFT",
          newState: updatedQuote.status,
          userId: "test-user",
          userName: "Test User",
          comments: "Draft edited in-place"
        }
      });
      console.log("Audit log created.");
    });
    console.log("SUCCESS!");
  } catch (err) {
    console.error("ERROR CAUGHT:", err);
  }
}

run();
