const fs = require('fs');
const path = require('path');

const walk = (dir) => {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else {
      if (file.endsWith('document.tsx')) results.push(file);
    }
  });
  return results;
};

const files = walk('src/components');

files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;

  // Replace colors
  content = content.replace(/#17686F/gi, '#134645');
  content = content.replace(/#07292A/gi, '#134645');

  // Fix Quotation
  if (file.includes('quotation-document.tsx')) {
    content = content.replace(
      /<View style=\{\{ flex: 1, marginLeft: 6, justifyContent: "center" \}\}>\s*<Text style=\{\{ fontSize: 6\.5, fontWeight: "bold" \}\}>Digitally signed by \{quotation\?\.preparedBy \|\| "Authorized Representative"\}<\/Text>\s*<Text style=\{\{ fontSize: 6, color: "#475569", marginTop: 2 \}\}>Date: \{formatSignatureDate\(quotation\?\.createdAt\)\}<\/Text>\s*<\/View>/g,
      `{quotation?.preparedBy ? (
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {quotation.preparedBy}</Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(quotation.createdAt)}</Text>
                </View>
              ) : null}`
    );

    content = content.replace(
      /<View style=\{\{ flex: 1, marginLeft: 6, justifyContent: "center" \}\}>\s*<Text style=\{\{ fontSize: 6\.5, fontWeight: "bold" \}\}>Digitally signed by \{quotation\?\.approvedBy \|\| "Approved Signatory"\}<\/Text>\s*<Text style=\{\{ fontSize: 6, color: "#475569", marginTop: 2 \}\}>Date: \{formatSignatureDate\(quotation\?\.createdAt\)\}<\/Text>\s*<\/View>/g,
      `{quotation?.approvedBy ? (
                <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                  <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {quotation.approvedBy}</Text>
                  <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(quotation.createdAt)}</Text>
                </View>
              ) : null}`
    );
  }

  // Fix PO
  if (file.includes('purchase-order-document.tsx')) {
    content = content.replace(
      /<View style=\{\{ flex: 1, marginLeft: 6, justifyContent: "center" \}\}>\s*<Text style=\{\{ fontSize: 6\.5, fontWeight: "bold" \}\}>Digitally signed by \{po\.authorizedBy\}<\/Text>\s*<Text style=\{\{ fontSize: 6, color: "#475569", marginTop: 2 \}\}>Date: \{formatSignatureDate\(po\.createdAt\)\}<\/Text>\s*<\/View>/g,
      `{po?.authorizedBy ? (
                    <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                      <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.authorizedBy}</Text>
                      <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                    </View>
                  ) : null}`
    );

    content = content.replace(
      /<View style=\{\{ flex: 1, marginLeft: 6, justifyContent: "center" \}\}>\s*<Text style=\{\{ fontSize: 6\.5, fontWeight: "bold" \}\}>Digitally signed by \{po\.approvedBy\}<\/Text>\s*<Text style=\{\{ fontSize: 6, color: "#475569", marginTop: 2 \}\}>Date: \{formatSignatureDate\(po\.createdAt\)\}<\/Text>\s*<\/View>/g,
      `{po?.approvedBy ? (
                    <View style={{ flex: 1, marginLeft: 6, justifyContent: "center" }}>
                      <Text style={{ fontSize: 6.5, fontWeight: "bold" }}>Digitally signed by {po.approvedBy}</Text>
                      <Text style={{ fontSize: 6, color: "#475569", marginTop: 2 }}>Date: {formatSignatureDate(po.createdAt)}</Text>
                    </View>
                  ) : null}`
    );
  }

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log("Updated", file);
  }
});
