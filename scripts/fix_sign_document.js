const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'documents', 'sign-document-dialog.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add Select imports
if (!content.includes('SelectContent')) {
  content = content.replace('import { Input } from "@/components/ui/input"', `import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"`);
}

// 2. Add admins prop
content = content.replace(
  /interface SignDocumentDialogProps \{[\s\S]*?revision: number\n\}/,
  `interface SignDocumentDialogProps {
  documentType: "Invoice" | "Delivery Order"
  documentNumber: string
  currentName?: string
  currentSignature?: string
  onSign: (data: { authorizedByName: string; authorizedBySignature: string }) => Promise<{ success: boolean; error?: string }>
  onRevise: () => Promise<{ success: boolean; error?: string }>
  status: string
  revision: number
  admins?: any[]
}`
);

content = content.replace(
  /export function SignDocumentDialog\(\{ documentType, documentNumber, currentName, currentSignature, onSign, onRevise, status, revision \}: SignDocumentDialogProps\) \{/,
  `export function SignDocumentDialog({ documentType, documentNumber, currentName, currentSignature, onSign, onRevise, status, revision, admins = [] }: SignDocumentDialogProps) {`
);

// 3. Change state to authorizedByUserId
content = content.replace(
  /const \[authorizedName, setAuthorizedName\] = useState\(currentName \|\| ""\)\n\s*const \[signatureImage, setSignatureImage\] = useState<string \| null>\(currentSignature \|\| null\)/,
  `const [authorizedByUserId, setAuthorizedByUserId] = useState(() => {
    if (currentName) {
      const match = admins.find((a: any) => a.name === currentName)
      if (match) return match.id
    }
    return ""
  })
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || currentName || ""
  const signatureImage = authorizedByUserId ? \`/signatures/\${authorizedByUserId}.png\` : (currentSignature || null)`
);

// 4. Remove the SignaturePad component and replace with dropdown and preview
const inputAreaRegex = /<div className="space-y-2">\s*<Label[\s\S]*?Authorized Person[\s\S]*?<\/div>\s*<\/div>\s*<div className="space-y-4">[\s\S]*?<\/div>\s*<\/div>\s*<\/div>/;

const newInputs = `<div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Authorized Person</Label>
            <Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId}>
              <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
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
            </Select>
          </div>

          <div className="space-y-4">
            <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Digital Signature</Label>
            <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">
              {signatureImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={signatureImage} alt="Preview" className="h-[90%] w-auto object-contain mix-blend-multiply" />
              ) : (
                <div className="text-center space-y-2 opacity-30">
                  <PenTool className="h-6 w-6 mx-auto text-[#17686F]" />
                  <p className="text-[9px] font-black uppercase tracking-widest">Select an approver</p>
                </div>
              )}
            </div>
          </div>
        </div>`;

content = content.replace(inputAreaRegex, newInputs);

fs.writeFileSync(filePath, content);
console.log("Patched sign-document-dialog.tsx");
