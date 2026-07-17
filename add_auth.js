const fs = require('fs');
const path = require('path');

const files = [
  'src/app/actions/delivery-order.ts',
  'src/app/actions/invoice.ts',
  'src/app/actions/job-order.ts',
  'src/app/actions/procurement.ts',
  'src/app/actions/supplier.ts',
  'src/app/actions/hr.ts'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  
  // Add imports if missing
  if (!content.includes('getServerSession')) {
    content = `import { getServerSession } from "next-auth"\nimport { authOptions } from "@/app/api/auth/[...nextauth]/route"\n` + content;
  } else if (!content.includes('authOptions')) {
    content = `import { authOptions } from "@/app/api/auth/[...nextauth]/route"\n` + content;
  }

  // Regex to find all export async function declarations
  // Need to handle multi-line params, so [\s\S]*? instead of [^)]*
  const regex = /export\s+async\s+function\s+\w+\s*\([\s\S]*?\)\s*\{/g;
  
  content = content.replace(regex, (match) => {
    return match + `\n  const sessionAuth = await getServerSession(authOptions);\n  if (!sessionAuth) throw new Error("Unauthorized");\n`;
  });

  fs.writeFileSync(file, content);
  console.log(`Processed ${file}`);
}
