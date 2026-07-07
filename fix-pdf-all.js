const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = dir + '/' + file;
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('-document.tsx')) results.push(file);
    }
  });
  return results;
}

const files = walk('src/components');

files.forEach(file => {
  let code = fs.readFileSync(file, 'utf8');
  let originalCode = code;

  // 1. Table containers: replace borderWidth: 1 with borderTop/Left
  code = code.replace(/table: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
  code = code.replace(/metaTable: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
  code = code.replace(/signatureContainer: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
  code = code.replace(/headerBox: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
  code = code.replace(/totalBox: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));
  code = code.replace(/infoBox: \{[\s\S]*?borderWidth: 1,[\s\S]*?\}/g, (m) => m.replace('borderWidth: 1', 'borderTopWidth: 1,\n    borderLeftWidth: 1'));


  // 2. Rows: remove borderBottomWidth: 1
  const rows = ['metaRow', 'tableHeaderRow', 'tableDataRow', 'summaryRow', 'sigHeader', 'infoRow', 'totalRow'];
  rows.forEach(r => {
    const regex = new RegExp(r + ': \\{[\\s\\S]*?\\}', 'g');
    code = code.replace(regex, (m) => m.replace(/borderBottomWidth: 1,?\s*/g, '').replace(/borderBottomColor: "[^"]+",?\s*/g, ''));
  });

  // 3. Cells: add borderBottomWidth: 1 and borderRightWidth: 1
  const cells = [
    'metaLabelDark', 'metaValueDark', 'metaRevDark', 
    'metaLabelWhite', 'metaValueWhite', 'metaValueWhiteLink', 
    'tableHeaderCell', 'col1', 'col2', 'col3', 'col4', 'col5', 'col6', 'col7',
    'col1Header', 'col2Header', 'col3Header', 'col4Header', 'col5Header', 'col6Header', 'col7Header',
    'summaryLabelCell', 'summaryValueCell', 
    'wordsLabelCell', 'wordsValueCell', 
    'signatureDataCell', 'signatureDataCellLast', 
    'sigBoxLeft', 'sigBoxRight', 'sigBoxCenter',
    'infoLabel', 'infoValue', 'totalLabel', 'totalValue', 'headerCell'
  ];

  cells.forEach(c => {
    const regex = new RegExp(c + ': \\{[\\s\\S]*?\\}', 'g');
    code = code.replace(regex, (m) => {
      let newM = m;
      if (!newM.includes('borderRightWidth: 1')) {
          newM = newM.replace(/(width: "[^"]+",)/, '$1 borderRightWidth: 1, borderRightColor: "#000000",');
      }
      if (!newM.includes('borderBottomWidth: 1')) {
          newM = newM.replace(/(width: "[^"]+",)/, '$1 borderBottomWidth: 1, borderBottomColor: "#000000",');
      }
      // If width isn't the first item, try flex
      if (newM === m) {
         if (!newM.includes('borderRightWidth: 1')) {
             newM = newM.replace(/(flex: \d+,)/, '$1 borderRightWidth: 1, borderRightColor: "#000000",');
         }
         if (!newM.includes('borderBottomWidth: 1')) {
             newM = newM.replace(/(flex: \d+,)/, '$1 borderBottomWidth: 1, borderBottomColor: "#000000",');
         }
      }
      return newM;
    });
  });

  if (code !== originalCode) {
    fs.writeFileSync(file, code);
    console.log('Fixed:', file);
  }
});
