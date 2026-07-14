import fs from 'fs';
import path from 'path';

const iconComponents = `
const MapPinIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M12 6.5c-1.93 0-3.5 1.57-3.5 3.5 0 2.62 3.5 6.5 3.5 6.5s3.5-3.88 3.5-6.5c0-1.93-1.57-3.5-3.5-3.5zm0 4.75c-.69 0-1.25-.56-1.25-1.25s.56-1.25 1.25-1.25 1.25.56 1.25 1.25-.56 1.25-1.25 1.25z" fill="#ffffff" />
  </svg>
);

const MailIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M17.5 8h-11c-.83 0-1.5.67-1.5 1.5v5c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-5c0-.83-.67-1.5-1.5-1.5zm-5.5 4l-4.5-3h9l-4.5 3z" fill="#ffffff" />
  </svg>
);

const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 flex-shrink-0">
    <circle cx="12" cy="12" r="12" fill="#17686F" />
    <path d="M15.5 13.5c-.6 0-1.2-.1-1.7-.3-.2-.1-.4 0-.5.2l-1.1 1.1c-1.6-.8-2.9-2.1-3.7-3.7l1.1-1.1c.1-.1.2-.3.2-.5-.2-.5-.3-1.1-.3-1.7 0-.3-.3-.6-.6-.6h-1.9c-.3 0-.6.3-.6.6 0 5 4 9 9 9 .3 0 .6-.3.6-.6v-1.9c0-.3-.3-.6-.6-.6z" fill="#ffffff" />
  </svg>
);
`;

const files = fs.readdirSync('src/components/documents').filter(f => f.endsWith('-view.tsx'));

files.forEach(f => {
  const filePath = path.join('src/components/documents', f);
  let content = fs.readFileSync(filePath, 'utf8');

  // Inject icon components if not present
  if (!content.includes('MapPinIcon = () =>')) {
    content = content.replace('export function ', iconComponents + '\nexport function ');
  }

  // Remove lucide icons from import if present
  content = content.replace(/MapPin, Mail, Phone, /g, '');
  content = content.replace(/MapPin, Mail, Phone/g, '');

  // 1. Fix the icons in the header block
  // Depending on the file, the header block might be styled differently or have lucide icons already
  content = content.replace(/<MapPin className="[^"]+" \/>/g, '<MapPinIcon />');
  content = content.replace(/<Mail className="[^"]+" \/>/g, '<MailIcon />');
  content = content.replace(/<Phone className="[^"]+" \/>/g, '<PhoneIcon />');

  // If it's a file that HAS NOT been patched yet, it might still have the old block without icons
  // But wait, I'll just regex replace the old block globally for unpatched files
  const oldHeaderPattern = /<div className="space-y-1">\s*<h2 className="text-\[13px\] font-black text-\[#17686F\] tracking-tight uppercase">Jedar Steel Factory ®<\/h2>\s*<p className="text-\[9px\] text-slate-500 font-bold leading-tight">Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates<\/p>\s*<p className="text-\[9px\] text-slate-500 font-bold">Email: info@jsf\.ae \| Mob: \+971 56 225 9998<\/p>\s*<\/div>/g;
  const newHeaderBlock = `<div className="space-y-2 mt-1">
            <h2 className="text-xl font-black text-black tracking-tight">Jedar Steel Factory ®</h2>
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <MapPinIcon />
                <p className="text-[10px] text-slate-800 font-bold leading-tight">Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates</p>
              </div>
              <div className="flex items-center gap-2">
                <MailIcon />
                <p className="text-[10px] text-slate-800 font-bold">info@jsf.ae</p>
              </div>
              <div className="flex items-center gap-2">
                <PhoneIcon />
                <p className="text-[10px] text-slate-800 font-bold">+971 56 225 9998</p>
              </div>
            </div>
          </div>`;
  content = content.replace(oldHeaderPattern, newHeaderBlock);

  // 2. Fix the Total in Words 30% / 70% column split
  // It looks like:
  // <tr className="bg-[#07292A] text-white font-bold">
  //   <td colSpan={2} className="p-1 border border-black text-center">Total in Words</td>
  //   <td colSpan={4} className="p-1 border border-black text-center">{totalInWords}</td>
  // </tr>
  const oldTotalInWords = /<tr className="bg-\[#07292A\] text-white font-bold">\s*<td colSpan=\{[12]\} className="p-1 border border-black text-center">Total in Words<\/td>\s*<td colSpan=\{[45]\} className="p-1 border border-black text-(left|center)[^"]*">\{totalInWords\}<\/td>\s*<\/tr>/g;
  
  const newTotalInWords = `<tr className="bg-[#07292A] text-white font-bold">
                <td colSpan={6} className="p-0 border border-black">
                  <div className="flex w-full">
                    <div style={{ width: "30%" }} className="border-r border-white p-1 flex items-center justify-center">Total in Words</div>
                    <div style={{ width: "70%" }} className="p-1 flex items-center justify-center text-center">{totalInWords}</div>
                  </div>
                </td>
              </tr>`;
  content = content.replace(oldTotalInWords, newTotalInWords);

  // 3. For any remaining colSpans (Subtotal, Tax, Total Amount), they should span exactly correctly.
  // In `proforma-invoice-view.tsx`, `tax-invoice-view.tsx`, `purchase-order-view.tsx`, etc.
  // They probably still have `<td colSpan={4}` and `<td colSpan={2}`.
  
  // Replace Subtotal Before Tax
  content = content.replace(
    /<tr className="font-bold">\s*<td colSpan=\{4\} className="bg-\[#17686F\] text-white p-1 border border-black text-right pr-4">Subtotal Before Tax<\/td>\s*<td colSpan=\{2\} className="p-1 border border-black text-right pr-4">\{subtotal.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<\/tr>/g,
    `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Subtotal Before Tax</td>
                <td colSpan={1} className="p-1 border border-black text-center">{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>`
  );
  content = content.replace(
    /<tr className="font-bold">\s*<td colSpan=\{4\} className="bg-\[#17686F\] text-white p-1 border border-black text-right pr-4">Tax \(VAT 5\%\)<\/td>\s*<td colSpan=\{2\} className="p-1 border border-black text-right pr-4">\{vat.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<\/tr>/g,
    `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Tax (VAT 5%)</td>
                <td colSpan={1} className="p-1 border border-black text-center">{vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>`
  );
  content = content.replace(
    /<tr className="font-bold">\s*<td colSpan=\{4\} className="bg-\[#17686F\] text-white p-1 border border-black text-right pr-4">Total Amount<\/td>\s*<td colSpan=\{2\} className="p-1 border border-black text-right pr-4">\{total.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<\/tr>/g,
    `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Total Amount</td>
                <td colSpan={1} className="p-1 border border-black text-center">{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              </tr>`
  );

  // 4. Center-align the item row columns
  content = content.replace(
    /<tr key=\{idx\} className="bg-white text-black">\s*<td className="p-1 border border-black font-bold">\{idx \+ 1\}<\/td>\s*<td className="p-1 border border-black text-left leading-tight font-bold">\s*\{item\.name\}\s*\{item\.spec \? <span className="font-medium text-slate-500"> \(\{item\.spec\}\)<\/span> : null\}\s*<\/td>\s*<td className="p-1 border border-black font-bold">\{item\.unit \|\| "PCS"\}<\/td>\s*<td className="p-1 border border-black">\{item\.unitPrice\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<td className="p-1 border border-black">\{item\.qty\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<td className="p-1 border border-black font-bold">\{\(item\.unitPrice \* item\.qty\)\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<\/tr>/g,
    `<tr key={idx} className="bg-white text-black text-center">
                  <td className="p-1 border border-black font-bold">{idx + 1}</td>
                  <td className="p-1 border border-black text-center leading-tight font-bold">
                    {item.name}
                    {item.spec ? <span className="font-medium text-slate-500"> ({item.spec})</span> : null}
                  </td>
                  <td className="p-1 border border-black font-bold">{item.unit || "PCS"}</td>
                  <td className="p-1 border border-black">{item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black font-bold">{(item.unitPrice * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>`
  );

  // For unpatched PO rows, they might use `item.description` instead of `item.name`
  content = content.replace(
    /<tr key=\{idx\} className="bg-white text-black">\s*<td className="p-1 border border-black font-bold">\{idx \+ 1\}<\/td>\s*<td className="p-1 border border-black text-left leading-tight font-bold">\{item\.description\}<\/td>\s*<td className="p-1 border border-black font-bold">\{item\.unit \|\| "PCS"\}<\/td>\s*<td className="p-1 border border-black">\{item\.unitPrice\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<td className="p-1 border border-black">\{item\.qty\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<td className="p-1 border border-black font-bold">\{\(item\.unitPrice \* item\.qty\)\.toLocaleString\(undefined, \{ minimumFractionDigits: 2 \}\)\}<\/td>\s*<\/tr>/g,
    `<tr key={idx} className="bg-white text-black text-center">
                  <td className="p-1 border border-black font-bold">{idx + 1}</td>
                  <td className="p-1 border border-black text-center leading-tight font-bold">{item.description}</td>
                  <td className="p-1 border border-black font-bold">{item.unit || "PCS"}</td>
                  <td className="p-1 border border-black">{item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black">{item.qty.toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                  <td className="p-1 border border-black font-bold">{(item.unitPrice * item.qty).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
                </tr>`
  );

  // Center align all Item Description headers
  content = content.replace(
    /<th className="p-1 border border-black text-left">Item Description<\/th>/g,
    `<th className="p-1 border border-black text-center">Item Description</th>`
  );

  // Also replace image headers to pdf-header.png and pdf-footer.png for all PDFs!
  content = content.replace(/"\/header-jsf.png"/g, '"/pdf-header.png"');
  content = content.replace(/"\/footer-jsf.png"/g, '"/pdf-footer.png"');

  // Fix borders in terms and conditions across all views
  content = content.replace(
    /<div className="border border-black p-2\.5 text-\[9px\] text-slate-800 leading-tight space-y-1 bg-slate-50\/50">/g,
    `<div className="border border-black p-2.5 text-[9px] text-black font-bold leading-tight space-y-1">`
  );
  content = content.replace(
    /<ul className="text-\[9px\] text-slate-800 space-y-1 pl-1 list-none font-medium leading-relaxed">/g,
    `<ul className="text-[9px] text-black space-y-1 pl-1 list-none font-bold leading-relaxed">`
  );

  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Patched', f);
});
