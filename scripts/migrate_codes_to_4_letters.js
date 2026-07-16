const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function updateCodes() {
  const clients = await prisma.client.findMany();
  for (const client of clients) {
    if (client.clientCode && client.clientCode.length === 3) {
      const baseCode = client.name
        .replace(/[^a-zA-Z]/g, "")
        .substring(0, 4)
        .toUpperCase()
        .padEnd(4, "X");
      
      let finalCode = baseCode;
      let counter = 1;
      let existing = await prisma.client.findFirst({
        where: { clientCode: finalCode }
      });
      while (existing) {
        if (existing.id === client.id) break;
        finalCode = `${baseCode}${counter}`;
        existing = await prisma.client.findFirst({
          where: { clientCode: finalCode }
        });
        counter++;
      }
      
      await prisma.client.update({
        where: { id: client.id },
        data: { clientCode: finalCode }
      });
      console.log(`Updated client ${client.name} from ${client.clientCode} to ${finalCode}`);
    }
  }

  const suppliers = await prisma.supplier.findMany();
  for (const supplier of suppliers) {
    // some might already be 4 characters or something, we'll just check if it's 3 characters long and update it
    // Wait, what if the 3 characters was correctly generated but the name only has 3 chars?
    // Oh, if it only has 3 characters, it gets padded to 4. 
    if (supplier.supplierCode && supplier.supplierCode.length === 3) {
      const baseCode = supplier.name
        .replace(/[^a-zA-Z]/g, "")
        .substring(0, 4)
        .toUpperCase()
        .padEnd(4, "X");
      
      let finalCode = baseCode;
      let counter = 1;
      let existing = await prisma.supplier.findFirst({
        where: { supplierCode: finalCode }
      });
      while (existing) {
        if (existing.id === supplier.id) break;
        finalCode = `${baseCode}${counter}`;
        existing = await prisma.supplier.findFirst({
          where: { supplierCode: finalCode }
        });
        counter++;
      }
      
      await prisma.supplier.update({
        where: { id: supplier.id },
        data: { supplierCode: finalCode }
      });
      console.log(`Updated supplier ${supplier.name} from ${supplier.supplierCode} to ${finalCode}`);
    }
  }
}

updateCodes().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
