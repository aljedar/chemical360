const fs = require('fs');

const invoicePath = 'src/app/actions/invoice.ts';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

if (!invoiceContent.includes('logActivity')) {
  invoiceContent = `"use server"\nimport { logActivity } from "@/lib/services/audit-service"\n` + invoiceContent.replace('"use server"\n', '');
}

const oldSignInvoice = `    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        authorizedByName: data.authorizedByName,
        authorizedBySignature: data.authorizedBySignature,
        status: "ISSUED"
      }
    })
    revalidatePath("/dashboard/invoices")`;

const newSignInvoice = `    const updated = await prisma.invoice.update({
      where: { id },
      data: {
        authorizedByName: data.authorizedByName,
        authorizedBySignature: data.authorizedBySignature,
        status: "ISSUED"
      }
    })

    await logActivity({
      entityType: "INVOICE",
      entityId: id,
      action: "SIGNED_AND_ISSUED",
      previousState: existing?.status || "DRAFT",
      newState: "ISSUED",
      userName: data.authorizedByName,
      comments: \`Digitally signed and issued by \${data.authorizedByName}\`
    })

    revalidatePath("/dashboard/invoices")`;

if (invoiceContent.includes(oldSignInvoice)) {
  invoiceContent = invoiceContent.replace(oldSignInvoice, newSignInvoice);
  fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
  console.log('✓ Successfully added audit logging to signInvoice in invoice.ts');
}
