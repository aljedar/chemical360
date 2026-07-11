const fs = require('fs');
const files = [
  'src/components/documents/invoice-document.tsx',
  'src/components/documents/purchase-order-document.tsx',
  'src/components/documents/delivery-note-document.tsx'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');

  // Fix missing commas before fontWeight
  content = content.replace(/"\s+fontWeight: 700/g, '", fontWeight: 700');
  content = content.replace(/"\s+fontWeight: 400/g, '", fontWeight: 400');
  content = content.replace(/"\s+fontWeight: 600/g, '", fontWeight: 600');
  
  // also handle single quotes just in case
  content = content.replace(/'\s+fontWeight: 700/g, "', fontWeight: 700");
  
  fs.writeFileSync(file, content, 'utf8');
  console.log(`Fixed syntax in ${file}`);
});
