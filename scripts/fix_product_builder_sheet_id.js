const fs = require('fs');

const actionPath = 'src/app/actions/product-builder.ts';
let actionContent = fs.readFileSync(actionPath, 'utf8').replace(/\r\n/g, '\n');

actionContent = actionContent.replaceAll('where: { manufacturingSheetId: id }', 'where: { sheetId: id }');
actionContent = actionContent.replaceAll('details: `Created Manufacturing Sheet', 'comments: `Created Manufacturing Sheet');
actionContent = actionContent.replaceAll('details: `Updated Manufacturing Sheet', 'comments: `Updated Manufacturing Sheet');

fs.writeFileSync(actionPath, actionContent, 'utf8');
console.log('✓ Fixed sheetId and comments in product-builder.ts');
