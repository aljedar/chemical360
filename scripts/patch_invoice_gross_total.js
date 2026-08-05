const fs = require('fs');

const invoicePath = 'src/app/actions/invoice.ts';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

const oldCalc = `    newAmount = sanitizedItems.reduce((sum, i) => sum + i.total, 0)
    newVatAmount = sanitizedItems.reduce((sum, i) => sum + (i.total * 0.05), 0)`;

const newCalc = `    const subtotal = sanitizedItems.reduce((sum, i) => sum + i.total, 0)
    newVatAmount = Math.round((subtotal * 0.05) * 100) / 100
    newAmount = Math.round((subtotal + newVatAmount) * 100) / 100`;

if (invoiceContent.includes(oldCalc)) {
  invoiceContent = invoiceContent.replace(oldCalc, newCalc);
  fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
  console.log('✓ Fixed reviseTaxInvoice in invoice.ts to calculate newAmount as Gross Total incl. 5% VAT');
}
