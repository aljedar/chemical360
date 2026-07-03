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

  // We only want to target the specific text and svg elements that form the JSF header:
  // Jedar Steel Factory, Address, Email, Phone
  // These are exactly:
  // <Text style={{ fontSize: 16, color: "#17686F"
  // <Path fill="#17686F" d="M12...
  // <Text style={{ fontSize: 8, color: "#17686F" }}>Etihad Street...
  // <Path fill="#17686F" d="M20...
  // <Path fill="#17686F" d="M6.62...
  // <Text style={{ fontSize: 8, color: "#17686F" }}>+971 56 225 9998...

  // Let's replace those safely by looking for "color: \"#17686F\"" but ONLY on lines containing Jedar, Etihad, +971
  // and fill="#17686F" ONLY on lines containing <Path
  
  const lines = content.split('\n');
  for (let i=0; i<lines.length; i++) {
    const line = lines[i];
    if (line.includes('Jedar Steel Factory') || line.includes('Etihad Street') || line.includes('+971 56 225 9998')) {
       lines[i] = line.replace(/color:\s*["']#17686F["']/gi, 'color: "#000000"');
    }
    // Also the icons before them:
    if (line.includes('<Path fill="#17686F"')) {
       lines[i] = line.replace(/fill="#17686F"/gi, 'fill="#000000"');
    }
  }
  content = lines.join('\n');
  
  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log("Updated safely", file);
  }
});
