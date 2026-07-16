const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'invoices', 'revise-proforma-dialog.tsx');
let content = fs.readFileSync(filePath, 'utf8');

if (!content.includes('SelectContent')) {
  content = content.replace('import { Input } from "@/components/ui/input"', `import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"`);
}

content = content.replace(
  /export function ReviseProformaDialog\(\{ invoice, customTrigger \}: \{[\s\S]*?invoice: any[\s\S]*?customTrigger\?: React\.ReactNode[\s\S]*?\}\) \{/,
  `export function ReviseProformaDialog({ invoice, admins = [], customTrigger }: { invoice: any, admins?: any[], customTrigger?: React.ReactNode }) {`
);

content = content.replace(
  /const \[authorizedName, setAuthorizedName\] = useState\(invoice\.authorizedByName \|\| ""\)\n\s*const \[signatureImage, setSignatureImage\] = useState<string \| null>\(invoice\.authorizedBySignature \|\| null\)/,
  `const [authorizedByUserId, setAuthorizedByUserId] = useState(() => {
    if (invoice.authorizedByName) {
      const match = admins.find((a: any) => a.name === invoice.authorizedByName)
      if (match) return match.id
    }
    return ""
  })
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || invoice.authorizedByName || ""
  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId}.png\` : (invoice.authorizedBySignature || null)`
);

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
console.log("Patched revise-proforma-dialog.tsx");
