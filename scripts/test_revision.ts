import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function run() {
  const q = await prisma.quotation.findFirst({ where: { status: { not: "DRAFT" } }, include: { quotationItems: true } });
  if (!q) {
    console.log("No non-draft quotation found.");
    return;
  }
  console.log("Found non-draft:", q.id, q.quotationNumber, q.version);

  try {
    const result = await prisma.$transaction(async (tx) => {
      let version = q.version + 1;
      const baseStr = (q.quotationNumber || "").split(' REV')[0];
      let quotationNumber = `${baseStr} REV${version - 1}`;

      await tx.quotation.update({
        where: { id: q.id },
        data: { status: "MODIFIED", finalStatus: "PENDING" }
      });
      console.log("Updated base quote to MODIFIED.");

      const newQuote = await tx.quotation.create({
        data: {
          enquiryId: q.enquiryId,
          clientId: q.clientId,
          quotationNumber,
          baseQuotationId: q.id,
          version,
          status: "PENDING",
          preparedBy: q.preparedBy,
          preparedBySignature: null,
          approvedBySignature: null,
          paymentTerms: q.paymentTerms,
          deliveryTerms: q.deliveryTerms,
          leadTime: q.leadTime,
          validity: q.validity,
          remarks: q.remarks,
        }
      });
      console.log("Created new quote:", newQuote.quotationNumber);

      await tx.quotationItem.createMany({
        data: q.quotationItems.map(item => ({
          quotationId: newQuote.id,
          itemCode: item.itemCode,
          name: item.name,
          qty: item.qty,
          unit: item.unit || "PCS",
          unitPrice: item.unitPrice
        }))
      });
      console.log("Created items.");
    });
    console.log("SUCCESS!");
  } catch (err) {
    console.error("ERROR CAUGHT:", err);
  }
}

run();
