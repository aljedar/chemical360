const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src/components/documents/sign-document-dialog.tsx');
let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('SignatureSelector')) {
  content = content.replace(/(import { Button } from "@\/components\/ui\/button")/, 'import { SignatureSelector } from "@/components/signatures/signature-selector"\n$1');
}

const regex = /<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name<\/Label>[\s\S]*?<Select value=\{authorizedByUserId\} onValueChange=\{setAuthorizedByUserId\} disabled=\{isSigned\}>[\s\S]*?<\/Select>/m;
const newSection = `<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name</Label>
            <SignatureSelector 
              value={authorizedByUserId} 
              onChange={setAuthorizedByUserId} 
              disabled={isSigned}
              className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs"
              placeholder="SELECT AUTHORIZED PERSON..."
            />`;

if (regex.test(content)) {
  content = content.replace(regex, newSection);
  
  const imgRegex = /<div className="space-y-2">\s*<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Signature<\/Label>[\s\S]*?<\/div>[\s\S]*?<\/div>\s*<\/div>/m;
  content = content.replace(imgRegex, '');
  
  content = content.replace(/const authorizedName = selectedAdmin\?\.name \|\| ""/, 'const authorizedName = authorizedByUserId');
  content = content.replace(/const signatureImage = authorizedByUserId \? `\/signatures\/\$\{authorizedByUserId\}\.png` : null/, 'const signatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId.replace(/ /g, \'_\')}.png` : null');
  
  fs.writeFileSync(filePath, content);
  console.log("Fixed sign-document-dialog");
} else {
  console.log("Regex didn't match for sign-document-dialog");
}
