const fs = require('fs');

// 1. Fix src/app/actions/product-builder.ts
const actionPath = 'src/app/actions/product-builder.ts';
let actionContent = fs.readFileSync(actionPath, 'utf8').replace(/\r\n/g, '\n');

actionContent = actionContent.replace('import { logActivity } from "@/lib/audit-logger"', 'import { logActivity } from "@/lib/services/audit-service"');

const oldDeletes = `    await prisma.$transaction([
      prisma.subAssemblyReference.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.manufacturingOperation.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.outsourcedServiceItem.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.bOQItem.deleteMany({ where: { manufacturingSheetId: id } }),
    ])`;

const newDeletes = `    await prisma.$transaction([
      prisma.manufacturingSheetSubAssembly.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.manufacturingSheetOperation.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.manufacturingSheetOutsourced.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.manufacturingSheetBOQ.deleteMany({ where: { manufacturingSheetId: id } }),
    ])`;

if (actionContent.includes(oldDeletes)) {
  actionContent = actionContent.replace(oldDeletes, newDeletes);
}

fs.writeFileSync(actionPath, actionContent, 'utf8');
console.log('✓ Fixed product-builder.ts imports and Prisma model names');

// 2. Fix src/components/product-builder/new-sheet-dialog.tsx
const dialogPath = 'src/components/product-builder/new-sheet-dialog.tsx';
let dialogContent = fs.readFileSync(dialogPath, 'utf8').replace(/\r\n/g, '\n');

dialogContent = dialogContent.replace('import { ActivityTimeline } from "@/components/activity-timeline"', 'import { ActivityTimeline } from "@/components/ui/ActivityTimeline"');

fs.writeFileSync(dialogPath, dialogContent, 'utf8');
console.log('✓ Fixed ActivityTimeline import in new-sheet-dialog.tsx');
