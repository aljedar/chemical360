const fs = require('fs');
const file = 'src/app/actions/job-order.ts';
let content = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

if (content.startsWith('import { sanitizeClientCode } from "@/lib/utils";\n"use server"')) {
  content = content.replace(
    'import { sanitizeClientCode } from "@/lib/utils";\n"use server"',
    '"use server"\n\nimport { sanitizeClientCode } from "@/lib/utils";'
  );
  fs.writeFileSync(file, content, 'utf8');
  console.log('✓ Successfully moved "use server" to top of job-order.ts');
} else {
  console.log('Notice: pattern not found or already fixed');
}
