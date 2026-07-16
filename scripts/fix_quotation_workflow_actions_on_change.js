const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/quotations/quotation-workflow-actions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Fix State
const searchState = `  const [preparedByUserId, setPreparedByUserId] = useState("")
  const preparedByName = preparedByUserId
  const signatureImage = preparedByUserId ? \`/signatures/\${preparedByUserId.replace(/ /g, '_')}.png\` : null

  const [authorizedByUserId, setAuthorizedByUserId] = useState("")
  const authorizedByName = authorizedByUserId
  const authorizedSignatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId.replace(/ /g, '_')}.png\` : null`;

const replaceState = `  const [preparedByUserId, setPreparedByUserId] = useState("")
  const preparedByName = preparedByUserId
  const [signatureImage, setSignatureImage] = useState<string | null>(null)

  const [authorizedByUserId, setAuthorizedByUserId] = useState("")
  const authorizedByName = authorizedByUserId
  const [authorizedSignatureImage, setAuthorizedSignatureImage] = useState<string | null>(null)`;

content = content.replace(searchState, replaceState);

// 2. Fix first occurrence of preparedByUserId selector
content = content.replace(
  /<div className="space-y-2">\s*<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By \(Signee Name\)<\/Label>\s*<SignatureSelector \s*value={preparedByUserId} \s*onChange={setPreparedByUserId} \s*className="rounded-xl h-14 bg-white border border-slate-100 text-\[#1D3534\] font-bold text-xs focus:ring-\[#17686F\]\/10 focus:border-\[#17686F\]\/30 transition-all"\s*placeholder="SELECT SIGNEE..."\s*\/>\s*<\/div>/g,
  `<SignatureSelector 
                      value={preparedByUserId} 
                      onChange={setPreparedByUserId} 
                      onSignatureChange={(val) => setSignatureImage(val || "")}
                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                      placeholder="SELECT SIGNEE..."
                      label="Prepared By (Signee Name)"
                      previewLabel="Signature Preview"
                      largePreview={true}
                    />`
);

// 3. Fix authorizedByUserId selector
content = content.replace(
  /<div className="space-y-2">\s*<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized Person Name<\/Label>\s*<SignatureSelector \s*value={authorizedByUserId} \s*onChange={setAuthorizedByUserId} \s*className="rounded-xl h-14 bg-white border border-slate-100 text-\[#1D3534\] font-bold text-xs focus:ring-\[#17686F\]\/10 focus:border-\[#17686F\]\/30 transition-all"\s*placeholder="SELECT AUTHORIZED PERSON..."\s*\/>\s*<\/div>/g,
  `<SignatureSelector 
                             value={authorizedByUserId} 
                             onChange={setAuthorizedByUserId} 
                             onSignatureChange={(val) => setAuthorizedSignatureImage(val || "")}
                             className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                             placeholder="SELECT AUTHORIZED PERSON..."
                             label="Authorized Person Name"
                             previewLabel="Signature Preview"
                             largePreview={true}
                           />`
);

// 4. Remove the manually rendered signature boxes if they exist
content = content.replace(
  /<div className="space-y-2">\s*<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Your Signature<\/Label>\s*<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">[\s\S]*?<\/div>\s*<\/div>/g,
  ''
);

fs.writeFileSync(filePath, content);
console.log('Done!');
