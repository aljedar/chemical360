const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/documents/sign-document-dialog.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Replace state block
const search1 = `  const authorizedName = authorizedByUserId\n  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId.replace(/ /g, '_')}.png\` : (currentSignature || null)`;
const replace1 = `  const authorizedName = authorizedByUserId\n  const [signatureImage, setSignatureImage] = useState<string | null>(currentSignature || null)`;

content = content.replace(search1, replace1);

// Add onSignatureChange to SignatureSelector
content = content.replace(
  /<SignatureSelector \s*value={authorizedByUserId} \s*onChange={setAuthorizedByUserId} /g,
  `<SignatureSelector \n              value={authorizedByUserId} \n              onChange={setAuthorizedByUserId} \n              onSignatureChange={(val) => setSignatureImage(val)} `
);

fs.writeFileSync(filePath, content);
console.log('Done!');
