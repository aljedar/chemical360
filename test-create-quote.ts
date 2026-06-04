import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function test() {
  const client = await prisma.client.findFirst();
  if (!client) throw new Error('No client');
  const item = await prisma.itemMaster.findFirst();
  if (!item) throw new Error('No item');
  console.log('Client:', client.id, 'Item:', item.itemCode);
  
  try {
    // Simulate createQuotation logic
    const tx = prisma;
    const lastEnq = await tx.enquiry.findFirst({ orderBy: { createdAt: 'desc' } });
    let newNumber = "JSF/ENQ/001";
    if (lastEnq && lastEnq.enquiryNumber) {
       const parts = lastEnq.enquiryNumber.split("/");
       if (parts.length > 2) {
          const num = parseInt(parts[2], 10);
          if (!isNaN(num)) {
             newNumber = `JSF/ENQ/${String(num + 1).padStart(3, "0")}`;
          }
       }
    }
    console.log('New Enquiry Number:', newNumber);
    // Check if newNumber exists
    const exists = await tx.enquiry.findUnique({ where: { enquiryNumber: newNumber } });
    if (exists) console.log('ERROR: Enquiry number already exists!');

    const yearString = new Date().getFullYear().toString().slice(-2)
    const latestQuote = await tx.quotation.findFirst({
      where: { quotationNumber: { startsWith: `JSF/QTN/${yearString}/` } },
      orderBy: { createdAt: 'desc' }
    })
    
    let nextSeq = 100
    if (latestQuote && latestQuote.quotationNumber) {
      console.log('Latest Quote Number:', latestQuote.quotationNumber);
      const parts = latestQuote.quotationNumber.split('/')
      if (parts.length >= 4) {
        const lastSeqStr = parts[3].split(' ')[0] 
        const lastSeq = parseInt(lastSeqStr, 10)
        if (!isNaN(lastSeq)) nextSeq = lastSeq + 1
      }
    }
    const quotationNumber = `JSF/QTN/${yearString}/${nextSeq} REV0`
    console.log('New Quote Number:', quotationNumber);
    const quoteExists = await tx.quotation.findUnique({ where: { quotationNumber } });
    if (quoteExists) console.log('ERROR: Quote number already exists!');

  } catch (e) {
    console.error(e);
  } finally {
    await prisma.$disconnect();
  }
}
test();
