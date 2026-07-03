const fs = require('fs');
const files = [
  'src/components/documents/purchase-order-document.tsx',
  'src/components/quotations/quotation-document.tsx',
  'src/components/documents/delivery-note-document.tsx',
  'src/components/documents/invoice-document.tsx'
];

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log("File not found", file);
    continue;
  }
  let content = fs.readFileSync(file, 'utf8');

  // Add import if not present
  if (!content.includes('import { formatSignatureDate }')) {
    content = content.replace('import React', 'import { formatSignatureDate } from "@/lib/utils/format-signature-date";\nimport React');
  }

  // Remove local formatSignatureDate definitions
  content = content.replace(/const formatSignatureDate =[\s\S]*?catch \(e\) \{\s*return "";\s*\}\s*\}/, '');

  fs.writeFileSync(file, content);
  console.log("Updated", file);
}
