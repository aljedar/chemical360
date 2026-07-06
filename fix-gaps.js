const fs = require('fs');

const files = [
  'src/components/documents/invoice-document.tsx',
  'src/components/documents/purchase-order-document.tsx',
  'src/components/documents/delivery-note-document.tsx',
  'src/components/quotations/quotation-document.tsx'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');

  // Remove minHeight from common row styles that shouldn't have gaps
  content = content.replace(/minHeight: \d+,/g, '');

  fs.writeFileSync(file, content);
  console.log(`Processed ${file}`);
}
