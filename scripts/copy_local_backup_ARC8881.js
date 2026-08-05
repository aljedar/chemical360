const fs = require('fs');
const path = require('path');

const srcDir = process.cwd();
const targetDir = 'D:\\2 0 2 6\\A R C Bck 2026\\ARC8881';

console.log(`Copying full codebase & database to ${targetDir}...`);

if (!fs.existsSync(targetDir)) {
  fs.mkdirSync(targetDir, { recursive: true });
}

function copyFolderSync(from, to) {
  if (!fs.existsSync(to)) {
    fs.mkdirSync(to, { recursive: true });
  }

  const items = fs.readdirSync(from);
  for (const item of items) {
    if (['node_modules', '.next', '.git'].includes(item)) continue;

    const srcPath = path.join(from, item);
    const destPath = path.join(to, item);
    const stat = fs.statSync(srcPath);

    if (stat.isDirectory()) {
      copyFolderSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

copyFolderSync(srcDir, targetDir);
console.log(`✅ Local Backup to ${targetDir} Completed Successfully!`);
