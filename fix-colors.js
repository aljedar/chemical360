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

  // We know right now basically everything is #134645 because of the previous script.
  // We want to map specific styles to #07292A and #17686F

  // 1. Meta dark labels:
  content = content.replace(/metaLabelDark:\s*\{\s*(?:width:\s*[^,]+,\s*)?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (match) => match.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));
  content = content.replace(/metaValueDark:\s*\{\s*(?:width:\s*[^,]+,\s*)?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (match) => match.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));
  content = content.replace(/metaRevDark:\s*\{\s*(?:width:\s*[^,]+,\s*)?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (match) => match.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));
  // And inline ones like <View style={[styles.metaRevDark, { ... backgroundColor: "#134645" ... }]}
  content = content.replace(/backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (match, offset, str) => {
    // We will do a generic replacement if it's in specific named objects. It's safer to just replace all #134645 using regex context.
    return match;
  });

  // Let's just do targeted string replacements for the styles we know.
  // We'll replace the block definitions.

  // tableHeaderRow
  content = content.replace(/tableHeaderRow:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#17686F'));
  
  // summaryLabelCell
  content = content.replace(/summaryLabelCell:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#17686F'));

  // wordsLabelCell
  content = content.replace(/wordsLabelCell:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));
  
  // wordsValueCell
  content = content.replace(/wordsValueCell:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));

  // sigHeader
  content = content.replace(/sigHeader:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));
  
  // signatureHeaderCell
  content = content.replace(/signatureHeaderCell:\s*\{[\s\S]*?backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, (m) => m.replace(/#[0-9A-Fa-f]{6}/, '#07292A'));

  // Inline metaRevDark
  content = content.replace(/metaRevDark, \{([^}]+)backgroundColor:\s*"#[0-9A-Fa-f]{6}"/g, 'metaRevDark, {$1backgroundColor: "#07292A"');

  // subledger headerText container inline bg?
  // Check if any #134645 are left over
  content = content.replace(/#134645/g, '#17686F'); // default remaining to 17686F if they were changed from 17686F originally

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log("Updated", file);
  }
});
