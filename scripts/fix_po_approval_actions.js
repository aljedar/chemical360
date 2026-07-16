const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/procurement/po-approval-actions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// Replace state block
const search1 = `  const authorizedName = authorizedByUserId\n  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId.replace(/ /g, '_')}.png\` : null`;
const replace1 = `  const authorizedName = authorizedByUserId\n  const [signatureImage, setSignatureImage] = useState<string | null>(null)`;
content = content.replace(search1, replace1);

// Add onSignatureChange
content = content.replace(
  /<SignatureSelector \n                      value={authorizedByUserId} \n                      onChange={setAuthorizedByUserId} \n                      className="rounded-xl h-14 bg-white border border-slate-100 text-\[#1D3534\] font-bold text-xs focus:ring-\[#17686F\]\/10 focus:border-\[#17686F\]\/30 transition-all"\n                      placeholder="SELECT AUTHORIZED PERSON..."\n                      label="Authorized Manager Name"\n                      previewLabel="Authorized Signature"\n                      largePreview={true}\n                    \/>/g,
  `<SignatureSelector 
                      value={authorizedByUserId} 
                      onChange={setAuthorizedByUserId} 
                      onSignatureChange={setSignatureImage}
                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                      placeholder="SELECT AUTHORIZED PERSON..."
                      label="Authorized Manager Name"
                      previewLabel="Authorized Signature"
                      largePreview={true}
                    />`
);

fs.writeFileSync(filePath, content);
console.log('Done!');
