const fs = require('fs-extra');
const path = require('path');

async function copyBackup() {
  const sourceDir = 'D:\\2 0 2 6\\arc system jsf';
  const destDir = 'D:\\2 0 2 6\\A R C Bck 2026\\ARC8882';

  console.log(`🚀 Creating local filesystem backup at ${destDir}...`);

  fs.ensureDirSync(destDir);

  await fs.copy(sourceDir, destDir, {
    filter: (src) => {
      const relative = path.relative(sourceDir, src);
      if (relative.startsWith('node_modules') || relative.startsWith('.next') || relative.startsWith('.git')) {
        return false;
      }
      return true;
    }
  });

  console.log(`✅ Local backup successfully created at ${destDir}!`);
}

copyBackup().catch(err => {
  console.error("Local copy error:", err);
  process.exit(1);
});
