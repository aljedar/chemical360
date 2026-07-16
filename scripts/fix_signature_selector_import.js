const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/signatures/signature-selector.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Add "use client" if it doesn't exist
if (!content.startsWith('"use client"')) {
  content = '"use client"\n' + content;
}

// Replace the import
content = content.replace(
  "import SignatureCanvas from 'react-signature-canvas'",
  "import dynamic from 'next/dynamic'\nconst SignatureCanvas = dynamic(() => import('react-signature-canvas'), { ssr: false })"
);

fs.writeFileSync(filePath, content);
console.log('Done!');
