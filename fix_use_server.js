const fs = require('fs');

const files = [
  'src/app/actions/client.ts',
  'src/app/actions/delivery-order.ts',
  'src/app/actions/hr.ts',
  'src/app/actions/invoice.ts',
  'src/app/actions/job-order.ts',
  'src/app/actions/procurement.ts',
  'src/app/actions/supplier.ts'
];

for (const file of files) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf-8');
    
    // Find where "use server" or 'use server' is
    const useServerRegex = /"use server"|'use server'/;
    if (useServerRegex.test(content)) {
      // Remove it from current position
      content = content.replace(useServerRegex, '');
      
      // Keep comments at the top if they exist (like eslint-disable), but for simplicity, Next.js allows "use server" at line 1 or right after comments.
      // Easiest is to just prepend it. Actually, if there's eslint-disable at the top, it should be above it or right below it.
      // Next.js usually wants it as the first string literal. 
      // Let's find /* eslint-disable */
      const eslintMatch = content.match(/^\/\* eslint-disable[^*]*\*\/\n/);
      if (eslintMatch) {
         content = content.replace(eslintMatch[0], '');
         content = eslintMatch[0] + '"use server"\n' + content;
      } else {
         content = '"use server"\n' + content;
      }
      
      // Clean up multiple empty lines at the top
      content = content.replace(/\n\s*\n\s*\n/g, '\n\n');
      
      fs.writeFileSync(file, content);
      console.log(`Fixed "use server" in ${file}`);
    }
  }
}
