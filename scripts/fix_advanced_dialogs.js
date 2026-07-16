const fs = require('fs');
const path = require('path');

// Fix purchase order form
{
  const filePath = path.join(__dirname, '..', 'src/components/procurement/purchase-order-form.tsx');
  let content = fs.readFileSync(filePath, 'utf8');

  if (!content.includes('SignatureSelector')) {
    content = content.replace(/(import { Button } from "@\/components\/ui\/button")/, 'import { SignatureSelector } from "@/components/signatures/signature-selector"\n$1');
  }

  // Find the authorized by section
  const regex = /<label className="text-\[9px\] font-black uppercase tracking-widest text-slate-400">Authorized By<\/label>[\s\S]*?<div className="relative group">[\s\S]*?<\/div>\s*<\/div>/m;
  const newSection = `<label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Authorized By (Signee Name)</label>
                   </div>
                   <div className="relative group">
                      <SignatureSelector 
                        value={form.watch("authorizedBy") || ""} 
                        onChange={(val) => {
                          form.setValue("authorizedBy", val)
                          form.setValue("authorizedBySignature", \`/signatures/\${val.replace(/ /g, '_')}.png\`)
                        }} 
                        className="bg-slate-50 border-slate-100 h-11 text-[11px] font-bold"
                        placeholder="NAME TO SIGN..."
                      />
                   </div>`;

  if (regex.test(content)) {
    content = content.replace(regex, newSection);
    fs.writeFileSync(filePath, content);
    console.log("Fixed purchase order form");
  } else {
    console.log("Regex didn't match for PO form");
  }
}

// Fix po-approval-actions
{
  const filePath = path.join(__dirname, '..', 'src/components/procurement/po-approval-actions.tsx');
  let content = fs.readFileSync(filePath, 'utf8');

  if (!content.includes('SignatureSelector')) {
    content = content.replace(/(import { Button } from "@\/components\/ui\/button")/, 'import { SignatureSelector } from "@/components/signatures/signature-selector"\n$1');
  }

  const regex = /<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name<\/Label>[\s\S]*?<Select value=\{authorizedByUserId\} onValueChange=\{setAuthorizedByUserId\}>[\s\S]*?<\/Select>/m;
  const newSection = `<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name</Label>
            <SignatureSelector 
              value={authorizedByUserId} 
              onChange={setAuthorizedByUserId} 
              className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs"
              placeholder="SELECT AUTHORIZED PERSON..."
            />`;

  if (regex.test(content)) {
    content = content.replace(regex, newSection);
    
    // Also remove the image preview block since SignatureSelector handles it
    const imgRegex = /<div className="space-y-2">\s*<Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Signature<\/Label>[\s\S]*?<\/div>[\s\S]*?<\/div>\s*<\/div>/m;
    content = content.replace(imgRegex, '');
    
    // update variable
    content = content.replace(/const authorizedName = selectedAdmin\?\.name \|\| ""/, 'const authorizedName = authorizedByUserId');
    content = content.replace(/const signatureImage = authorizedByUserId \? `\/signatures\/\$\{authorizedByUserId\}\.png` : null/, 'const signatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId.replace(/ /g, \'_\')}.png` : null');
    
    fs.writeFileSync(filePath, content);
    console.log("Fixed po-approval-actions");
  } else {
    console.log("Regex didn't match for po-approval-actions");
  }
}
