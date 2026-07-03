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

  // Replace text colors and svg fills that were set to #17686F with #000000
  content = content.replace(/color:\s*['"]#17686F['"]/gi, 'color: "#000000"');
  content = content.replace(/fill=['"]#17686F['"]/gi, 'fill="#000000"');
  
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log("Updated", file);
  }
});
