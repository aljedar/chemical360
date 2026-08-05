const fs = require('fs');

const pagePath = 'src/app/dashboard/accounts/chart/page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8').replace(/\r\n/g, '\n');

const oldLoop = `  for (const c of clients) {
    const code = c.clientCode || generateUniqueShortcode(c.name, takenCodes);
    takenCodes.add(code);
    clientShortcodes.set(c.id, code);
  }

  for (const s of suppliers) {
    const code = s.supplierCode || generateUniqueShortcode(s.name, takenCodes);
    takenCodes.add(code);
    supplierShortcodes.set(s.id, code);
  }`;

const newLoop = `  for (const c of clients) {
    const isNumeric = c.clientCode && /^\\d+$/.test(c.clientCode);
    const code = (!isNumeric && c.clientCode) ? c.clientCode : generateUniqueShortcode(c.name, takenCodes);
    takenCodes.add(code);
    clientShortcodes.set(c.id, code);
  }

  for (const s of suppliers) {
    const isNumeric = s.supplierCode && /^\\d+$/.test(s.supplierCode);
    const code = (!isNumeric && s.supplierCode) ? s.supplierCode : generateUniqueShortcode(s.name, takenCodes);
    takenCodes.add(code);
    supplierShortcodes.set(s.id, code);
  }`;

if (pageContent.includes(oldLoop)) {
  pageContent = pageContent.replace(oldLoop, newLoop);
  fs.writeFileSync(pagePath, pageContent, 'utf8');
  console.log('✓ Successfully fixed Chart of Accounts page to generate clean 3-letter shortcodes (e.g. #TOT) for pills');
} else {
  console.log('⚠️ oldLoop not matched in page.tsx');
}
