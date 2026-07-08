const fs = require('fs');

function fixPNL() {
  const path = 'src/app/dashboard/accounts/reports/profit-and-loss/profit-and-loss-client.tsx';
  let code = fs.readFileSync(path, 'utf8');

  if (!code.includes('PreviewLink')) {
    code = code.replace('import Link from "next/link"', 'import Link from "next/link"\nimport { PreviewLink } from "@/components/shared/preview-link"');
  }

  code = code.replace(/<Link\n([^<]*)href={`\/dashboard\/accounts\/reports\/ledger/g, '<PreviewLink\n$1href={`/dashboard/accounts/reports/ledger');
  code = code.replace(/<\/Link>\n\s*\)\)\)\}/g, '</PreviewLink>\n          )))}\n');
  // Actually, let's just do a string replace of the exact lines
  
  // PNL exact:
  code = code.replace(
    /<\/div>\n\s*<\/Link>\n\s*\)\)\)\}/,
    '</div>\n            </PreviewLink>\n          )))}'
  );
  
  fs.writeFileSync(path, code);
}

function fixBalanceSheet() {
  const path = 'src/app/dashboard/accounts/reports/balance-sheet/page.tsx';
  let code = fs.readFileSync(path, 'utf8');

  if (!code.includes('PreviewLink')) {
    code = code.replace('import Link from "next/link"', 'import Link from "next/link"\nimport { PreviewLink } from "@/components/shared/preview-link"');
  }

  // Replace open tags
  code = code.replace(/<Link/g, '<PreviewLink');
  code = code.replace(/<\/Link>/g, '</PreviewLink>');
  // wait, are there other Links? Yes, print button? No, print button is a component.
  // Let's check if there are other Links in Balance sheet.
  // Actually, I can just replace all Links in Balance sheet because all links in balance sheet go to the ledger!
  
  fs.writeFileSync(path, code);
}

fixPNL();
fixBalanceSheet();
console.log('Fixed PNL and Balance Sheet');
