const fs = require('fs');
const file = 'src/app/actions/accounting.ts';
let content = fs.readFileSync(file, 'utf8');

const target = `validateJournalLines(data.lines);`;
const replacement = `validateJournalLines(data.lines);

    // 1b. Validate Duplicate Reference Number if provided
    if (data.reference && data.reference.trim() !== "") {
      const existingRef = await db.journalEntry.findFirst({
        where: { reference: data.reference.trim() }
      });
      if (existingRef) {
        throw new Error(\`Reference number '\${data.reference.trim()}' already exists. Please use a unique reference number.\`);
      }
    }`;

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(file, content, 'utf8');
  console.log('Successfully patched accounting.ts');
} else {
  console.log('Target string not found');
}
