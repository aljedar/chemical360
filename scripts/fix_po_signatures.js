const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'procurement', 'po-approval-actions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add Select imports
if (!content.includes('SelectContent')) {
  content = content.replace('import { Input } from "@/components/ui/input"', `import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"`);
}

// 2. Change state from authorizedName / signatureImage to userId based
content = content.replace(
  /const \[authorizedName, setAuthorizedName\] = useState\(""\)\n\s*const \[signatureImage, setSignatureImage\] = useState<string \| null>\(null\)/,
  `const [authorizedByUserId, setAuthorizedByUserId] = useState("")
  const selectedAdmin = users.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || ""
  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId}.png\` : null`
);

// 3. Replace the Input datalist with Select
const inputRegex = /<Input[\s\S]*?id="approver"[\s\S]*?<\/datalist>\s*<\/div>/;
const selectElement = `<Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId}>
                      <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                        <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
                      </SelectTrigger>
                      <SelectContent>
                        {users && users.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                            {users.map((u: any) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.name || u.email}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                      </SelectContent>
                    </Select>
                 </div>`;
content = content.replace(inputRegex, selectElement);

// 4. Replace the signature upload logic
const sigRegex = /<div className="relative">[\s\S]*?<\/div>\s*<\/div>\s*<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">[\s\S]*?<\/div>/;
const newSigElement = `</div>
                 <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">
                   {signatureImage ? (
                     <img src={signatureImage} alt="Preview" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                   ) : (
                     <div className="text-center space-y-2 opacity-30">
                       <Info className="h-6 w-6 mx-auto text-[#17686F]" />
                       <p className="text-[9px] font-black uppercase tracking-widest">Select an approver to preview signature</p>
                     </div>
                   )}
                 </div>`;
content = content.replace(sigRegex, newSigElement);

fs.writeFileSync(filePath, content);
console.log("Patched po-approval-actions.tsx");
