const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  {
    path: 'src/components/quotations/new-quotation-dialog.tsx',
    search: `<FormItem className="space-y-2">\n                          <div className="flex items-center justify-between">\n                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</FormLabel>\n                          </div>\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                              />\n                          </FormControl>`,
    replace: `<FormItem className="space-y-0">\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                                label="Prepared By (Signee Name)"\n                                previewLabel="Digital Signature"\n                              />\n                          </FormControl>`
  },
  {
    path: 'src/components/invoices/create-invoice-dialog.tsx',
    search: `<FormItem className="space-y-2">\n                          <div className="flex items-center justify-between">\n                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By</FormLabel>\n                          </div>\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                              />\n                          </FormControl>`,
    replace: `<FormItem className="space-y-0">\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                                label="Prepared By (Signee Name)"\n                                previewLabel="Digital Signature"\n                              />\n                          </FormControl>`
  },
  {
    path: 'src/components/job-orders/create-job-order-dialog.tsx',
    search: `<FormItem className="space-y-2">\n                          <div className="flex items-center justify-between">\n                            <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By</FormLabel>\n                          </div>\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                              />\n                          </FormControl>`,
    replace: `<FormItem className="space-y-0">\n                          <FormControl>\n                              <SignatureSelector \n                                value={field.value || ""} \n                                onChange={field.onChange} \n                                className="bg-slate-50 border-slate-100 h-10 text-xs font-bold text-[#17686F]"\n                                label="Prepared By (Signee Name)"\n                                previewLabel="Digital Signature"\n                              />\n                          </FormControl>`
  },
  {
    path: 'src/components/procurement/purchase-order-form.tsx',
    search: `<div className="flex flex-col gap-2 flex-1 max-w-md w-full">\n                      <div className="flex items-center justify-between gap-4">\n                         <label className="text-[9px] font-black uppercase tracking-widest text-slate-400">Authorized By (Signee Name)</label>\n                      </div>\n                      <div className="relative group">\n                         <SignatureSelector \n                           value={form.watch("authorizedBy") || ""} \n                           onChange={(val) => {\n                             form.setValue("authorizedBy", val)\n                             form.setValue("authorizedBySignature", \`/signatures/\${val.replace(/ /g, '_')}.png\`)\n                           }} \n                           className="bg-slate-50 border-slate-100 h-11 text-[11px] font-bold"\n                           placeholder="NAME TO SIGN..."\n                         />\n                      </div>\n                   </div>`,
    replace: `<div className="flex flex-col gap-2 w-full mt-4">\n                         <SignatureSelector \n                           value={form.watch("authorizedBy") || ""} \n                           onChange={(val) => {\n                             form.setValue("authorizedBy", val)\n                             form.setValue("authorizedBySignature", \`/signatures/\${val.replace(/ /g, '_')}.png\`)\n                           }} \n                           className="bg-slate-50 border-slate-100 h-11 text-[11px] font-bold"\n                           placeholder="NAME TO SIGN..."\n                           label="Authorized By (Signee Name)"\n                           previewLabel="Digital Signature"\n                         />\n                   </div>`
  },
  {
    path: 'src/components/documents/sign-document-dialog.tsx',
    search: `<div className="space-y-2">\n            <Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name</Label>\n            <SignatureSelector \n              value={authorizedByUserId} \n              onChange={setAuthorizedByUserId} \n              disabled={isSigned}\n              className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n              placeholder="SELECT AUTHORIZED PERSON..."\n            />\n          </div>`,
    replace: `<div>\n            <SignatureSelector \n              value={authorizedByUserId} \n              onChange={setAuthorizedByUserId} \n              disabled={isSigned}\n              className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n              placeholder="SELECT AUTHORIZED PERSON..."\n              label="Authorized Signatory Name"\n              previewLabel="Signature Preview"\n              largePreview={true}\n            />\n          </div>`
  },
  {
    path: 'src/components/procurement/po-approval-actions.tsx',
    search: `<div className="space-y-2">\n                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized By (Signee Name)</Label>\n                  <SignatureSelector \n                    value={authorizedByUserId} \n                    onChange={setAuthorizedByUserId} \n                    className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                    placeholder="SELECT SIGNEE..."\n                  />\n                </div>`,
    replace: `<div>\n                  <SignatureSelector \n                    value={authorizedByUserId} \n                    onChange={setAuthorizedByUserId} \n                    className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                    placeholder="SELECT SIGNEE..."\n                    label="Authorized By (Signee Name)"\n                    previewLabel="Signature Preview"\n                    largePreview={true}\n                  />\n                </div>`
  },
  {
    path: 'src/components/quotations/quotation-workflow-actions.tsx',
    search: `<div className="space-y-2">\n                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>\n                    <SignatureSelector \n                      value={preparedByUserId} \n                      onChange={setPreparedByUserId} \n                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                      placeholder="SELECT SIGNEE..."\n                    />\n                  </div>`,
    replace: `<div>\n                    <SignatureSelector \n                      value={preparedByUserId} \n                      onChange={setPreparedByUserId} \n                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                      placeholder="SELECT SIGNEE..."\n                      label="Prepared By (Signee Name)"\n                      previewLabel="Signature Preview"\n                      largePreview={true}\n                    />\n                  </div>`
  },
  {
    path: 'src/components/quotations/quotation-workflow-actions.tsx',
    search: `<div className="space-y-2">\n                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>\n                    <SignatureSelector \n                      value={preparedByUserId} \n                      onChange={setPreparedByUserId} \n                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                      placeholder="SELECT SIGNEE..."\n                    />\n                  </div>`,
    replace: `<div>\n                    <SignatureSelector \n                      value={preparedByUserId} \n                      onChange={setPreparedByUserId} \n                      className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                      placeholder="SELECT SIGNEE..."\n                      label="Prepared By (Signee Name)"\n                      previewLabel="Signature Preview"\n                      largePreview={true}\n                    />\n                  </div>`
  },
  {
    path: 'src/components/quotations/quotation-workflow-actions.tsx',
    search: `<div className="space-y-2">\n                           <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized By (Signee Name)</Label>\n                           <SignatureSelector \n                             value={authorizedByUserId} \n                             onChange={setAuthorizedByUserId} \n                             className="rounded-xl h-14 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                             placeholder="SELECT SIGNEE..."\n                           />\n                         </div>`,
    replace: `<div>\n                           <SignatureSelector \n                             value={authorizedByUserId} \n                             onChange={setAuthorizedByUserId} \n                             className="rounded-xl h-14 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"\n                             placeholder="SELECT SIGNEE..."\n                             label="Authorized By (Signee Name)"\n                             previewLabel="Signature Preview"\n                             largePreview={true}\n                           />\n                         </div>`
  }
];

filesToUpdate.forEach(item => {
  const fullPath = path.join(__dirname, '..', item.path);
  if (fs.existsSync(fullPath)) {
    let content = fs.readFileSync(fullPath, 'utf8');
    if (content.includes(item.search)) {
      content = content.replace(item.search, item.replace);
      fs.writeFileSync(fullPath, content);
      console.log('Updated', item.path);
    } else {
      console.log('Search string not found in', item.path);
    }
  } else {
    console.log('File not found:', item.path);
  }
});
