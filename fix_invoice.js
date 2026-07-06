const fs = require('fs');

function fixTable(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');

  // Replace minHeight in rows that should stretch naturally
  // Wait, only remove minHeight from tableRow, wordsRow, metaRow, etc.
  content = content.replace(/minHeight: \d+,/g, '');

  // Wrap items table headers in View
  const headerCols = ['colNoHeader', 'colDescHeader', 'colUnitHeader', 'colPriceHeader', 'colQtyHeader', 'colAmountHeader', 'col1Header', 'col2Header', 'col3Header', 'col4Header', 'col5Header', 'col6Header'];
  for (const col of headerCols) {
    const regex = new RegExp(`<Text style=\\{\\[styles\\.tableHeaderCol, styles\\.${col}\\]\\}>(.*?)<\\/Text>`, 'g');
    content = content.replace(regex, `<View style={styles.${col}}><Text style={styles.tableHeaderCol}>$1</Text></View>`);
    
    // Also quotation headers have different style array
    const regex2 = new RegExp(`<Text style=\\{\\[styles\\.tableHeaderCell, styles\\.${col}\\]\\}>(.*?)<\\/Text>`, 'g');
    content = content.replace(regex2, `<View style={styles.${col}}><Text style={styles.tableHeaderCell}>$1</Text></View>`);
  }

  // Wrap table data cells
  const dataCols = ['colNo', 'colDesc', 'colUnit', 'colPrice', 'colQty', 'colAmount', 'col1', 'col2', 'col3', 'col4', 'col5', 'col6'];
  for (const col of dataCols) {
    // Some are `<Text style={styles.col1}>{idx + 1}</Text>`
    // Some are `<Text style={[styles.col2, { ... }]}>{item.description}</Text>`
    const regex = new RegExp(`<Text style=\\{styles\\.${col}\\}\\s*>(.*?)<\\/Text>`, 'gs');
    content = content.replace(regex, (match, p1) => {
        let align = 'center';
        if (col.includes('Desc') || col === 'col2') align = 'left';
        if (col.includes('Amount') || col.includes('Price') || col === 'col4' || col === 'col6') align = 'center';
        return `<View style={styles.${col}}><Text style={{ textAlign: "${align}", fontSize: 7.5, color: "#000000" }}>${p1.trim()}</Text></View>`;
    });
  }

  // Summary labels and values
  content = content.replace(/<Text style=\{styles\.summaryLabelCell\}>(.*?)<\/Text>/g, '<View style={styles.summaryLabelCell}><Text style={{ color: "#ffffff", fontSize: 8 }}>$1</Text></View>');
  content = content.replace(/<Text style=\{styles\.summaryValueCell\}>(.*?)<\/Text>/g, '<View style={styles.summaryValueCell}><Text style={{ color: "#000000", fontSize: 8 }}>$1</Text></View>');

  // Words row
  content = content.replace(/<View style=\{styles\.wordsLabelCell\}><Text>Total in Words<\/Text><\/View>/g, '<View style={[styles.wordsLabelCell, {justifyContent: "center", alignItems: "center"}]}><Text>Total in Words</Text></View>');

  fs.writeFileSync(filePath, content);
  console.log('Fixed', filePath);
}

fixTable('src/components/documents/invoice-document.tsx');
fixTable('src/components/documents/purchase-order-document.tsx');
fixTable('src/components/documents/delivery-note-document.tsx');
fixTable('src/components/quotations/quotation-document.tsx');
