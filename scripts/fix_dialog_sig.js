const fs = require('fs');

const dialogFile = 'src/components/accounts/create-journal-dialog.tsx';
let dialogContent = fs.readFileSync(dialogFile, 'utf8');

// Replace function signature
dialogContent = dialogContent.replace(
  'initialData,',
  'initialData,\n  isDuplicate = false,'
);

dialogContent = dialogContent.replace(
  'initialData?: any,',
  'initialData?: any,\n  isDuplicate?: boolean,'
);

fs.writeFileSync(dialogFile, dialogContent, 'utf8');
console.log('✓ Successfully updated signature in CreateJournalDialog.tsx');
