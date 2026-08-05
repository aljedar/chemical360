const fs = require('fs');

const invoicePath = 'src/app/actions/invoice.ts';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

const oldConvertPath = `      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          jobOrderId: data.jobOrderId,
          amount: data.amount,
          vatAmount: data.vatAmount,`;

const newConvertPath = `      const itemsSubtotal = (data.items && data.items.length > 0)
        ? data.items.reduce((s, i) => s + (i.total || (i.quantity * i.unitPrice)), 0)
        : data.amount;
      const calculatedVat = Math.round((itemsSubtotal * 0.05) * 100) / 100;
      const calculatedGross = Math.round((itemsSubtotal + calculatedVat) * 100) / 100;

      invoice = await prisma.invoice.create({
        data: {
          invoiceNumber,
          jobOrderId: data.jobOrderId,
          amount: calculatedGross,
          vatAmount: calculatedVat,`;

if (invoiceContent.includes(oldConvertPath)) {
  invoiceContent = invoiceContent.replace(oldConvertPath, newConvertPath);
  fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
  console.log('✓ Successfully patched convertProformaToTaxInvoice to guarantee gross total incl. 5% VAT for upcoming entries');
}
