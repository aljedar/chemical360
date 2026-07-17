const fs = require('fs');

const files = [
  'src/app/actions/client.ts',
  'src/app/actions/delivery-order.ts',
  'src/app/actions/invoice.ts',
  'src/app/actions/job-order.ts',
  'src/app/actions/procurement.ts',
  'src/app/actions/supplier.ts',
  'src/app/actions/hr.ts',
  'src/app/api/upload-signature/route.ts'
];

for (const file of files) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf-8');
    content = content.replace(/from "@\/app\/api\/auth\/\[\.\.\.nextauth\]\/route"/g, 'from "@/lib/auth"');
    fs.writeFileSync(file, content);
    console.log(`Updated import in ${file}`);
  }
}
