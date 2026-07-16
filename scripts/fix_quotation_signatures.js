const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '..', 'src', 'components', 'quotations', 'quotation-workflow-actions.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add selectedAdminId states and remove signatureImage states
content = content.replace(
  /const \[preparedByName, setPreparedByName\] = useState\(""\)\n\s*const \[signatureImage, setSignatureImage\] = useState<string \| null>\(null\)/,
  `const [preparedByUserId, setPreparedByUserId] = useState("")
  const [approvedByUserId, setApprovedByUserId] = useState("")
  
  const selectedPreparedAdmin = admins.find(a => a.id === preparedByUserId)
  const preparedByName = selectedPreparedAdmin?.name || ""
  const signatureImage = preparedByUserId ? \`/signatures/\${preparedByUserId}.png\` : null

  const selectedApprovedAdmin = admins.find(a => a.id === approvedByUserId)
  const approvedByName = selectedApprovedAdmin?.name || ""
  const approvedSignatureImage = approvedByUserId ? \`/signatures/\${approvedByUserId}.png\` : null`
);

// 2. Also remove approvedByName and approvedSignatureImage if they exist below
content = content.replace(/const \[approvedByName, setApprovedByName\] = useState\(""\)\n\s*const \[approvedSignatureImage, setApprovedSignatureImage\] = useState<string \| null>\(null\)/, '');

// 3. Replace the Prepared By Select block (Draft stage)
const preparedSelectRegex1 = /<Select value=\{preparedByName\} onValueChange=\{setPreparedByName\}>[\s\S]*?<\/Select>/;
const newPreparedSelect = `<Select value={preparedByUserId} onValueChange={setPreparedByUserId}>
                      <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                        <SelectValue placeholder="SELECT SIGNEE..." />
                      </SelectTrigger>
                      <SelectContent>
                        {admins && admins.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                            {admins.map(admin => (
                              <SelectItem key={admin.id} value={admin.id}>
                                {admin.name || admin.email}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                      </SelectContent>
                    </Select>`;
content = content.replace(preparedSelectRegex1, newPreparedSelect);

// 4. Replace the Signature Image upload blocks (Draft stage)
const signatureUploadRegex1 = /<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">[\s\S]*?<\/div>\s*<\/div>\s*<Button/m;
const newSignatureBox1 = `<div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                       {signatureImage ? (
                         <img src={signatureImage} alt="Signature" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                       ) : (
                         <div className="text-center space-y-2 opacity-30">
                           <Info className="h-6 w-6 mx-auto text-[#17686F]" />
                           <p className="text-[9px] font-black uppercase tracking-widest">Select a signee to preview signature</p>
                         </div>
                       )}
                    </div>
                  </div>

                  <Button`;
content = content.replace(signatureUploadRegex1, newSignatureBox1);

// 5. Replace the Signature block for Pending Revision Stage (Sign Revision)
// The same structure exists around line 282
const preparedSelectRegex2 = /<Select value=\{preparedByName\} onValueChange=\{setPreparedByName\}>[\s\S]*?<\/Select>/;
content = content.replace(preparedSelectRegex2, newPreparedSelect);
const signatureUploadRegex2 = /<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">[\s\S]*?<\/div>\s*<\/div>\s*<Button/m;
content = content.replace(signatureUploadRegex2, newSignatureBox1);


// 6. Replace Approved By Select block (Approve Quotation)
const approvedSelectRegex = /<Select value=\{approvedByName\} onValueChange=\{setApprovedByName\}>[\s\S]*?<\/Select>/;
const newApprovedSelect = `<Select value={approvedByUserId} onValueChange={setApprovedByUserId}>
                              <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                                <SelectValue placeholder="SELECT APPROVER..." />
                              </SelectTrigger>
                              <SelectContent>
                                {admins && admins.length > 0 && (
                                  <SelectGroup>
                                    <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                                    {admins.map(admin => (
                                      <SelectItem key={admin.id} value={admin.id}>
                                        {admin.name || admin.email}
                                      </SelectItem>
                                    ))}
                                  </SelectGroup>
                                )}
                              </SelectContent>
                            </Select>`;
content = content.replace(approvedSelectRegex, newApprovedSelect);

// 7. Replace Approved Signature block
const approvedSignatureRegex = /<div className="h-32 w-full bg-slate-50\/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">[\s\S]*?<\/div>\s*<\/div>\s*<Button/m;
const newApprovedSignatureBox = `<div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                               {approvedSignatureImage ? (
                                 <img src={approvedSignatureImage} alt="Signature" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                               ) : (
                                 <div className="text-center space-y-2 opacity-30">
                                   <Info className="h-6 w-6 mx-auto text-[#17686F]" />
                                   <p className="text-[9px] font-black uppercase tracking-widest">Select an approver to preview signature</p>
                                 </div>
                               )}
                            </div>
                          </div>

                          <Button`;
content = content.replace(approvedSignatureRegex, newApprovedSignatureBox);

fs.writeFileSync(filePath, content);
console.log("Successfully patched quotation-workflow-actions.tsx");
