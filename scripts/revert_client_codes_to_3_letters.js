const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function revertCodes() {
  const clients = await prisma.client.findMany();
  for (const client of clients) {
    if (client.clientCode && client.clientCode.length === 4) {
      const baseCode = client.name
        .replace(/[^a-zA-Z]/g, "")
        .substring(0, 3)
        .toUpperCase()
        .padEnd(3, "X");
      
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
      console.log(`Reverted client ${client.name} from ${client.clientCode} to ${finalCode}`);
    }
  }
}

revertCodes().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
