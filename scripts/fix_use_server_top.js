const fs = require('fs');

function fixTopDirective(filePath) {
  let content = fs.readFileSync(filePath, 'utf8').replace(/\r\n/g, '\n');
  if (content.startsWith('import { evaluateDocumentRevisionState } from "@/lib/revision-governance"\n"use server"\n')) {
    content = content.replace('import { evaluateDocumentRevisionState } from "@/lib/revision-governance"\n"use server"\n', '"use server"\nimport { evaluateDocumentRevisionState } from "@/lib/revision-governance"\n');
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`✓ Fixed "use server" at top of ${filePath}`);
  }
}

fixTopDirective('src/app/actions/invoice.ts');
fixTopDirective('src/app/actions/procurement.ts');
