const fs = require('fs');

// 1. Add ActivityTimeline to Item Master details page
const itemPath = 'src/app/dashboard/item-master/[id]/page.tsx';
let itemContent = fs.readFileSync(itemPath, 'utf8').replace(/\r\n/g, '\n');

if (!itemContent.includes('ActivityTimeline')) {
  itemContent = `import { ActivityTimeline } from "@/components/ui/ActivityTimeline"\n` + itemContent;
  const insertBefore = `      </div>\n    </div>\n  )\n}`;
  const replacement = `        </div>\n\n        {/* Activity Timeline */}\n        <div className="mt-8">\n          <ActivityTimeline entityId={item.id} />\n        </div>\n      </div>\n    </div>\n  )\n}`;
  if (itemContent.includes(insertBefore)) {
    itemContent = itemContent.replace(insertBefore, replacement);
    fs.writeFileSync(itemPath, itemContent, 'utf8');
    console.log('✓ Added ActivityTimeline to item-master/[id]/page.tsx');
  }
}

// 2. Add ActivityTimeline to Invoices details page
const invoicePath = 'src/app/dashboard/invoices/[id]/page.tsx';
let invoiceContent = fs.readFileSync(invoicePath, 'utf8').replace(/\r\n/g, '\n');

if (!invoiceContent.includes('ActivityTimeline')) {
  invoiceContent = `import { ActivityTimeline } from "@/components/ui/ActivityTimeline"\n` + invoiceContent;
  const insertBefore = `    </div>\n  )\n}`;
  const replacement = `      {/* ── Activity Timeline ── */}\n      <div className="print:hidden mt-8">\n        <ActivityTimeline entityId={invoice.id} />\n      </div>\n    </div>\n  )\n}`;
  if (invoiceContent.includes(insertBefore)) {
    invoiceContent = invoiceContent.replace(insertBefore, replacement);
    fs.writeFileSync(invoicePath, invoiceContent, 'utf8');
    console.log('✓ Added ActivityTimeline to invoices/[id]/page.tsx');
  }
}
