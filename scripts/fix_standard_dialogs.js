const fs = require('fs');
const path = require('path');

const componentsToFix = [
  'src/components/quotations/new-quotation-dialog.tsx',
  'src/components/invoices/create-invoice-dialog.tsx',
  'src/components/job-orders/create-job-order-dialog.tsx'
];

componentsToFix.forEach(relPath => {
  const filePath = path.join(__dirname, '..', relPath);
  let content = fs.readFileSync(filePath, 'utf8');

  if (!content.includes('SignatureSelector')) {
    // Add import right after the lucide-react import or similar
    content = content.replace(/(import { Button } from "@\/components\/ui\/button")/, 'import { SignatureSelector } from "@/components/signatures/signature-selector"\n$1');
  }

  // Find the prepared by section
  const regex = /<FormLabel className="text-\[10px\] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By.*?<\/FormLabel>[\s\S]*?<FormControl>[\s\S]*?<div className="relative group">[\s\S]*?<\/Select>[\s\S]*?<\/div>\s*<\/FormControl>/m;

  const newSection = `<FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By</FormLabel>
                          </div>
                          <FormControl>
                              <SignatureSelector 
                                value={field.value || ""} 
                                onChange={field.onChange} 
                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"
                              />
                          </FormControl>`;
                          
  if (regex.test(content)) {
    content = content.replace(regex, newSection);
    fs.writeFileSync(filePath, content);
    console.log("Fixed", relPath);
  } else {
    console.log("Regex didn't match for", relPath);
  }
});
