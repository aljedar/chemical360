const fs = require('fs');
const path = require('path');

// Fix quotation-workflow-actions
{
  const filePath = path.join(__dirname, '..', 'src/components/quotations/quotation-workflow-actions.tsx');
  let content = fs.readFileSync(filePath, 'utf8');

  if (!content.includes('SignatureSelector')) {
    content = content.replace(/(import { Button } from "@\/components\/ui\/button")/, 'import { SignatureSelector } from "@/components/signatures/signature-selector"\n$1');
  }

  // Find all signature selectors in this file (there are multiple)
  
  // 1. Prepared By (Submit Quotation)
  let regex = /<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By \(Signee Name\)<\/Label>[\s\S]*?<Select value=\{preparedByUserId\} onValueChange=\{setPreparedByUserId\}>[\s\S]*?<\/Select>/g;
  let newSection = `<Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>
                    <SignatureSelector 
                      value={preparedByUserId} 
                      onChange={setPreparedByUserId} 
                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs"
                      placeholder="SELECT SIGNEE..."
                    />`;
  content = content.replace(regex, newSection);
  
  // 2. Authorized By (Approve Quotation)
  regex = /<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized Manager Name<\/Label>[\s\S]*?<Select value=\{authorizedByUserId\} onValueChange=\{setAuthorizedByUserId\}>[\s\S]*?<\/Select>/g;
  newSection = `<Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized Manager Name</Label>
                    <SignatureSelector 
                      value={authorizedByUserId} 
                      onChange={setAuthorizedByUserId} 
                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs"
                      placeholder="SELECT AUTHORIZED PERSON..."
                    />`;
  content = content.replace(regex, newSection);

  // Remove the Your Signature blocks
  const imgRegex = /<div className="space-y-2">\s*<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Your Signature<\/Label>[\s\S]*?<\/div>[\s\S]*?<\/div>\s*<\/div>/g;
  content = content.replace(imgRegex, '');
  
  const digitalRegex = /<div className="space-y-4">\s*<div className="flex items-center justify-between ml-1">\s*<Label className="text-\[10px\] font-black uppercase tracking-widest text-slate-400">Digital Signature<\/Label>[\s\S]*?<\/div>[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/g;
  content = content.replace(digitalRegex, '');
  
  // Fix the variables
  content = content.replace(/const preparedByName = preparedByAdmin\?\.name \|\| ""/g, 'const preparedByName = preparedByUserId');
  content = content.replace(/const signatureImage = preparedByUserId \? `\/signatures\/\$\{preparedByUserId\}\.png` : null/g, 'const signatureImage = preparedByUserId ? `/signatures/${preparedByUserId.replace(/ /g, \'_\')}.png` : null');
  
  content = content.replace(/const authorizedByName = authorizedByAdmin\?\.name \|\| ""/g, 'const authorizedByName = authorizedByUserId');
  content = content.replace(/const authorizedSignatureImage = authorizedByUserId \? `\/signatures\/\$\{authorizedByUserId\}\.png` : null/g, 'const authorizedSignatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId.replace(/ /g, \'_\')}.png` : null');
  
  fs.writeFileSync(filePath, content);
  console.log("Fixed quotation-workflow-actions");
}
