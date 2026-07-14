import fs from 'fs';
import path from 'path';

const files = fs.readdirSync('src/components/documents').filter(f => f.endsWith('-view.tsx'));

files.forEach(f => {
  const filePath = path.join('src/components/documents', f);
  let content = fs.readFileSync(filePath, 'utf8');

  // Fix "Total in Words" in ALL files
  // Match any <tr> that contains "Total in Words"
  const trRegex = /<tr[^>]*>[\s\S]*?Total in Words[\s\S]*?<\/tr>/g;
  
  content = content.replace(trRegex, (match) => {
    // If it's already using the flex structure, leave it alone
    if (match.includes('<div className="flex w-full">')) return match;
    
    // We assume the variable used for words is {totalInWords} or {amountInWords}
    const isAmount = match.includes('{amountInWords}');
    const varName = isAmount ? '{amountInWords}' : '{totalInWords}';
    
    return `<tr className="bg-[#07292A] text-white font-bold">
                <td colSpan={6} className="p-0 border border-black">
                  <div className="flex w-full">
                    <div style={{ width: "30%" }} className="border-r border-white p-1 flex items-center justify-center">Total in Words</div>
                    <div style={{ width: "70%" }} className="p-1 flex items-center justify-center text-center">${varName}</div>
                  </div>
                </td>
              </tr>`;
  });
  
  // For Subtotal Before Tax
  const subtotalRegex = /<tr[^>]*>\s*<td[^>]*>Subtotal Before Tax<\/td>\s*<td[^>]*>(.*?)<\/td>\s*<\/tr>/g;
  content = content.replace(subtotalRegex, (match, val) => {
    return `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Subtotal Before Tax</td>
                <td colSpan={1} className="p-1 border border-black text-center">${val}</td>
              </tr>`;
  });

  // For Tax (VAT 5%)
  const vatRegex = /<tr[^>]*>\s*<td[^>]*>Tax \(VAT 5\%\)<\/td>\s*<td[^>]*>(.*?)<\/td>\s*<\/tr>/g;
  content = content.replace(vatRegex, (match, val) => {
    return `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Tax (VAT 5%)</td>
                <td colSpan={1} className="p-1 border border-black text-center">${val}</td>
              </tr>`;
  });

  // For Total Amount / Total Amount After Tax
  const totalRegex = /<tr[^>]*>\s*<td[^>]*>Total Amount.*?<\/td>\s*<td[^>]*>(.*?)<\/td>\s*<\/tr>/g;
  content = content.replace(totalRegex, (match, val) => {
    // If it's already using the new structure, leave it alone
    if (match.includes('colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center"')) return match;
    
    return `<tr className="font-bold">
                <td colSpan={5} className="bg-[#17686F] text-white p-1 border border-black text-center">Total Amount</td>
                <td colSpan={1} className="p-1 border border-black text-center">${val}</td>
              </tr>`;
  });

  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Fixed tables in', f);
});
