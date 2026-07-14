import fs from 'fs';
import path from 'path';

const filePath = path.join(process.cwd(), 'src/components/documents/quotation-view.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add MapPin, Mail, Phone to imports
content = content.replace(
  'import { Printer } from "lucide-react"',
  'import { Printer, MapPin, Mail, Phone, CheckCircle2 } from "lucide-react"'
);

// 2. Fix the header client info section
content = content.replace(
  /<div className="space-y-1">\s*<h2 className="text-\[13px\] font-black text-\[#17686F\] tracking-tight uppercase">Jedar Steel Factory ®<\/h2>\s*<p className="text-\[9px\] text-slate-500 font-bold leading-tight">Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates<\/p>\s*<p className="text-\[9px\] text-slate-500 font-bold">Email: info@jsf\.ae \| Mob: \+971 56 225 9998<\/p>\s*<\/div>/g,
  `<div className="space-y-2 mt-1">
            <h2 className="text-xl font-black text-black tracking-tight">Jedar Steel Factory ®</h2>
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#17686F]" />
                <p className="text-[10px] text-slate-800 font-bold leading-tight">Etihad Street, Umm El Thoub 1, UAQ, United Arab Emirates</p>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#17686F]" />
                <p className="text-[10px] text-slate-800 font-bold">info@jsf.ae</p>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#17686F]" />
                <p className="text-[10px] text-slate-800 font-bold">+971 56 225 9998</p>
              </div>
            </div>
          </div>`
);

// 3. Fix table colSpans and borders for summary rows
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

content = content.replace(
  /<tr className="bg-\[#07292A\] text-white font-bold">\s*<td colSpan=\{2\} className="p-1 border border-black text-center">Total in Words<\/td>\s*<td colSpan=\{4\} className="p-1 border border-black text-left pl-4">\{totalInWords\}<\/td>\s*<\/tr>/g,
  `<tr className="bg-[#07292A] text-white font-bold">
                <td colSpan={2} className="p-1 border border-black text-center">Total in Words</td>
                <td colSpan={4} className="p-1 border border-black text-center">{totalInWords}</td>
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

// center align the Item Description header
content = content.replace(
  /<th className="p-1 border border-black text-left">Item Description<\/th>/g,
  `<th className="p-1 border border-black text-center">Item Description</th>`
);


// 5. Change the terms and conditions box to be exactly like before. Wait, earlier there was a border around the remarks. Let's make sure it's boxed just like they wanted or didn't want? In the second screenshot, the remarks HAVE a border. The user complained about the second screenshot being "pooo". So they probably HATE the border!
// In the old `@react-pdf/renderer` layout, it was:
/*
  remarksBox: {
    border: "1px solid #000",
    padding: 6,
    marginTop: 8,
  }
*/
// Wait, if the old one had a border, why are they complaining?
// They are complaining about ALL of it (the missing icons, the weird spacing, the broken colSpans in the total row!).
// Let's just remove the `bg-slate-50/50` from the remarks box to make it plain white with a black border, exactly like the old one.

content = content.replace(
  /<div className="border border-black p-2\.5 text-\[9px\] text-slate-800 leading-tight space-y-1 bg-slate-50\/50">/g,
  `<div className="border border-black p-2.5 text-[9px] text-black font-bold leading-tight space-y-1">`
);

// Change the Terms list text color to black and bold
content = content.replace(
  /<ul className="text-\[9px\] text-slate-800 space-y-1 pl-1 list-none font-medium leading-relaxed">/g,
  `<ul className="text-[9px] text-black space-y-1 pl-1 list-none font-bold leading-relaxed">`
);

fs.writeFileSync(filePath, content, 'utf8');
console.log('Patched quotation-view.tsx');
