require('dotenv').config({ path: '.env' });
const { execSync } = require('child_process');

console.log("Pushing Prisma schema...");
execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit', env: process.env });
console.log("Schema pushed successfully.");
