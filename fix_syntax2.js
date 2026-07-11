const fs = require('fs');
const files = [
  'src/components/documents/invoice-document.tsx',
  'src/components/documents/purchase-order-document.tsx',
  'src/components/documents/delivery-note-document.tsx'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');

  // Fix missing commas anywhere before fontWeight when there's no comma
  content = content.replace(/([0-9"'])\s+fontWeight: (\d+|"[a-z]+")/g, '$1, fontWeight: $2');
  
  fs.writeFileSync(file, content, 'utf8');
  console.log(`Fixed syntax in ${file}`);
});
