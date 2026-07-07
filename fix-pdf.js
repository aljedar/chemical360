const fs = require('fs');
let code = fs.readFileSync('src/components/quotations/quotation-document.tsx', 'utf8');

// 1. Table containers: replace borderWidth: 1 with borderTop/Left
code = code.replace(/table: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
code = code.replace(/metaTable: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
code = code.replace(/signatureContainer: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));

// 2. Rows: remove borderBottomWidth: 1
const rows = ['metaRow', 'tableHeaderRow', 'tableDataRow', 'summaryRow', 'sigHeader'];
rows.forEach(r => {
  const regex = new RegExp(r + ': \\{[\\s\\S]*?\\}', 'g');
  code = code.replace(regex, (m) => m.replace(/borderBottomWidth: 1,?\s*/, '').replace(/borderBottomColor: "[^"]+",?\s*/, ''));
});

// 3. Cells: add borderBottomWidth: 1 and borderRightWidth: 1
const cells = [
  'metaLabelDark', 'metaValueDark', 'metaRevDark', 
  'metaLabelWhite', 'metaValueWhite', 'metaValueWhiteLink', 
  'tableHeaderCell', 'col1', 'col2', 'col3', 'col4', 'col5', 'col6', 
  'col1Header', 'col2Header', 'col3Header', 'col4Header', 'col5Header', 'col6Header', 
  'summaryLabelCell', 'summaryValueCell', 
  'wordsLabelCell', 'wordsValueCell', 
  'signatureDataCell', 'signatureDataCellLast', 
  'sigBoxLeft', 'sigBoxRight'
];

cells.forEach(c => {
  const regex = new RegExp(c + ': \\{[\\s\\S]*?\\}', 'g');
  code = code.replace(regex, (m) => {
    let newM = m;
    if (!newM.includes('borderRightWidth: 1')) {
        // Find a place to insert
        newM = newM.replace(/width: "[^"]+",/, '$& borderRightWidth: 1, borderRightColor: "#000000",');
    }
    if (!newM.includes('borderBottomWidth: 1')) {
        newM = newM.replace(/width: "[^"]+",/, '$& borderBottomWidth: 1, borderBottomColor: "#000000",');
    }
    return newM;
  });
});

fs.writeFileSync('src/components/quotations/quotation-document.tsx', code);
console.log('Done!');
