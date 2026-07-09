const fs = require('fs');
const files = [
  'src/components/documents/invoice-document.tsx',
  'src/components/documents/delivery-note-document.tsx',
  'src/components/documents/purchase-order-document.tsx',
  'src/components/procurement/grn-document.tsx'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf-8');

  // tableHeaderCell bold
  content = content.replace(/tableHeaderCell: \{\s*color: "#ffffff",\s*fontSize: 8,\s*fontWeight: "normal",/g, 'tableHeaderCell: {\n    color: "#ffffff",\n    fontSize: 8,\n    fontWeight: "bold",');

  // summaryLabelCell bold
  content = content.replace(/summaryLabelCell: \{\s*width: "85%",\s*borderBottomWidth: 1,\s*borderBottomColor: "#000000",\s*backgroundColor: "#17686F",\s*color: "#ffffff",\s*fontSize: 8,\s*fontWeight: "normal",/g, 'summaryLabelCell: {\n    width: "85%",\n    borderBottomWidth: 1,\n    borderBottomColor: "#000000",\n    backgroundColor: "#17686F",\n    color: "#ffffff",\n    fontSize: 8,\n    fontWeight: "bold",');

  // summaryValueCell bold
  content = content.replace(/summaryValueCell: \{\s*width: "15%",\s*borderBottomWidth: 1,\s*borderBottomColor: "#000000",\s*borderRightWidth: 1,\s*borderRightColor: "#000000",\s*backgroundColor: "#ffffff",\s*color: "#000000",\s*fontSize: 8,\s*fontWeight: "normal",/g, 'summaryValueCell: {\n    width: "15%",\n    borderBottomWidth: 1,\n    borderBottomColor: "#000000",\n    borderRightWidth: 1,\n    borderRightColor: "#000000",\n    backgroundColor: "#ffffff",\n    color: "#000000",\n    fontSize: 8,\n    fontWeight: "bold",');

  // wordsLabelCell bold
  content = content.replace(/wordsLabelCell: \{\s*width: "30%",\s*borderBottomWidth: 1,\s*borderBottomColor: "#000000",\s*backgroundColor: "#07292A",\s*color: "#ffffff",\s*fontSize: 8,\s*fontWeight: "normal",/g, 'wordsLabelCell: {\n    width: "30%",\n    borderBottomWidth: 1,\n    borderBottomColor: "#000000",\n    backgroundColor: "#07292A",\n    color: "#ffffff",\n    fontSize: 8,\n    fontWeight: "bold",');

  // wordsValueCell bold
  content = content.replace(/wordsValueCell: \{\s*width: "70%",\s*borderBottomWidth: 1,\s*borderBottomColor: "#000000",\s*borderRightWidth: 1,\s*borderRightColor: "#000000",\s*backgroundColor: "#07292A",\s*color: "#ffffff",\s*fontSize: 8,\s*fontWeight: "normal",/g, 'wordsValueCell: {\n    width: "70%",\n    borderBottomWidth: 1,\n    borderBottomColor: "#000000",\n    borderRightWidth: 1,\n    borderRightColor: "#000000",\n    backgroundColor: "#07292A",\n    color: "#ffffff",\n    fontSize: 8,\n    fontWeight: "bold",');

  // col2 center
  content = content.replace(/<View style=\{styles\.col2\}><Text style=\{\{\s*textAlign: "left"/g, '<View style={styles.col2}><Text style={{ textAlign: "center"');

  // Subtotal inline bold
  content = content.replace(/<Text style=\{\{\s*color: "#ffffff",\s*fontSize: 8\s*\}\}>Subtotal Before Tax<\/Text>/g, '<Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Subtotal Before Tax</Text>');
  content = content.replace(/<Text style=\{\{\s*color: "#000000",\s*fontSize: 8\s*\}\}>\{subtotal\.toLocaleString/g, '<Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{subtotal.toLocaleString');

  // Tax inline bold
  content = content.replace(/<Text style=\{\{\s*color: "#ffffff",\s*fontSize: 8\s*\}\}>Tax \(VAT 5%\)<\/Text>/g, '<Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Tax (VAT 5%)</Text>');
  content = content.replace(/<Text style=\{\{\s*color: "#000000",\s*fontSize: 8\s*\}\}>\{vat\.toLocaleString/g, '<Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{vat.toLocaleString');

  // Total Amount inline bold
  content = content.replace(/<Text style=\{\{\s*color: "#ffffff",\s*fontSize: 8\s*\}\}>Total Amount<\/Text>/g, '<Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total Amount</Text>');
  content = content.replace(/<Text style=\{\{\s*color: "#000000",\s*fontSize: 8\s*\}\}>\{total\.toLocaleString/g, '<Text style={{ color: "#000000", fontSize: 8, fontWeight: "bold" }}>{total.toLocaleString');

  // Total in words bold
  content = content.replace(/<Text style=\{\{\s*color: "#ffffff",\s*fontSize: 8\s*\}\}>Total in Words<\/Text>/g, '<Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>Total in Words</Text>');
  content = content.replace(/<Text style=\{\{\s*color: "#ffffff",\s*fontSize: 8\s*\}\}>\{totalInWords\}<\/Text>/g, '<Text style={{ color: "#ffffff", fontSize: 8, fontWeight: "bold" }}>{totalInWords}</Text>');

  fs.writeFileSync(file, content, 'utf-8');
});
console.log('Update complete');
