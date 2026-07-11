const fs = require('fs');
const files = [
  'src/components/documents/invoice-document.tsx',
  'src/components/documents/purchase-order-document.tsx',
  'src/components/documents/delivery-note-document.tsx'
];

files.forEach(file => {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, 'utf8');

  // Helper function to append properties inside CSS classes
  const appendProps = (className, props) => {
    const regex = new RegExp(`(${className}: \\{[^}]*)(\\})`, 'g');
    content = content.replace(regex, (match, p1, p2) => {
      // Ensure we don't double add
      if (p1.includes('borderRightWidth') || p1.includes('borderRightColor')) {
        // replace existing borderRightWidth
        p1 = p1.replace(/borderRightWidth:\s*[^,}\n]+/g, 'borderRightWidth: 1');
        p1 = p1.replace(/borderRightColor:\s*[^,}\n]+/g, 'borderRightColor: "#000000"');
        return p1 + p2;
      }
      // Add a comma if not there
      const lastChar = p1.trim().slice(-1);
      const separator = (lastChar === ',' || lastChar === '{') ? '' : ', ';
      return `${p1}${separator}${props}${p2}`;
    });
  };

  // Standardize right cell borders for Meta Tables and Item Tables
  appendProps('metaValueCell', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('metaValueDark', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('revCell', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('metaRevDark', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('colAmount', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('colAmountHeader', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('colBalance', 'borderRightWidth: 1, borderRightColor: "#000000"');
  appendProps('colBalanceHeader', 'borderRightWidth: 1, borderRightColor: "#000000"');
  
  // Specifically force metaLabel to have a clean borderRight too
  appendProps('metaLabel', 'borderRightWidth: 1, borderRightColor: "#000000"');

  // Also replace any "#000000" variations
  content = content.replace(/borderColor:\s*["']#\d+["']/g, 'borderColor: "#000000"');

  fs.writeFileSync(file, content, 'utf8');
  console.log(`Patched borders in ${file}`);
});
