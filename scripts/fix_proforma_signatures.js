const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'quotations', 'proforma-invoice-dialog.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add Select imports if not present
if (!content.includes('SelectContent')) {
  content = content.replace('import { Input } from "@/components/ui/input"', `import { Input } from "@/components/ui/input"\nimport { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"`);
}

// 2. Add admins to props
content = content.replace(
  /export function ProformaInvoiceDialog\(\{ quotation, customTrigger \}: \{[\s\S]*?quotation: any,[\s\S]*?customTrigger\?: React\.ReactNode[\s\S]*?\}\) \{/,
  `export function ProformaInvoiceDialog({ quotation, admins = [], customTrigger }: { quotation: any, admins?: any[], customTrigger?: React.ReactNode }) {`
);

// 3. Replace state
content = content.replace(
  /const \[authorizedName, setAuthorizedName\] = React\.useState\(""\)\n\s*const \[signatureImage, setSignatureImage\] = React\.useState<string \| null>\(null\)/,
  `const [authorizedByUserId, setAuthorizedByUserId] = React.useState("")
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || ""
  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId}.png\` : null`
);

// 4. Replace Input with Select
const inputRegex = /<Input[\s\S]*?placeholder="Enter authorized person's name"[\s\S]*?\/>/;
const newSelect = `<Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId}>
                              <SelectTrigger className="rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                                <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
                              </SelectTrigger>
                              <SelectContent>
                                {admins && admins.length > 0 && (
                                  <SelectGroup>
                                    <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                                    {admins.map((u: any) => (
                                      <SelectItem key={u.id} value={u.id}>
                                        {u.name || u.email}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                )}
                              </SelectContent>
                            </Select>`;
content = content.replace(inputRegex, newSelect);

// 5. Replace signature upload block
const sigRegex = /<div className="relative">[\s\S]*?<\/div>\s*<\/div>\s*<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">[\s\S]*?<\/div>/;
const newSigBlock = `</div>
                          <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">
                            {signatureImage ? (
                              <img src={signatureImage} alt="Signature" className="h-full w-auto object-contain mix-blend-multiply" />
                            ) : (
                              <div className="text-center space-y-2 opacity-30">
                                <Plus className="h-6 w-6 mx-auto text-[#17686F]" />
                                <p className="text-[9px] font-black uppercase tracking-widest">Select an approver to preview signature</p>
                              </div>
                            )}
                          </div>`;
content = content.replace(sigRegex, newSigBlock);

fs.writeFileSync(filePath, content);
console.log("Patched proforma-invoice-dialog.tsx");
