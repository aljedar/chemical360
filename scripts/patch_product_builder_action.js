const fs = require('fs');

const actionPath = 'src/app/actions/product-builder.ts';
let actionContent = fs.readFileSync(actionPath, 'utf8').replace(/\r\n/g, '\n');

if (!actionContent.includes('import { logActivity }')) {
  actionContent = `import { logActivity } from "@/lib/audit-logger"\n` + actionContent;
}

// Add audit log to createManufacturingSheet
const createTarget = `    revalidatePath("/dashboard/product-builder")
    revalidatePath("/dashboard/item-master")
    revalidatePath(\`/dashboard/item-master/\${header.itemMasterId}\`)
    
    return result`;

const createReplacement = `    // Audit logging
    await logActivity({
      entityId: result.id,
      entityType: "MANUFACTURING_SHEET",
      action: "CREATED",
      details: \`Created Manufacturing Sheet #\${result.sheetNumber} (Rev \${result.revision})\`,
      userId: (session.user as any)?.id,
      userName: session.user?.name || session.user?.email || "System User"
    })

    revalidatePath("/dashboard/product-builder")
    revalidatePath("/dashboard/item-master")
    revalidatePath(\`/dashboard/item-master/\${header.itemMasterId}\`)
    
    return result`;

if (actionContent.includes(createTarget)) {
  actionContent = actionContent.replace(createTarget, createReplacement);
}

// Add updateManufacturingSheet function
const updateFunction = `
export async function updateManufacturingSheet(id: string, data: any) {
  const session = await getServerSession(authOptions);
  if (!session) throw new Error("Unauthorized");

  return await safeAction(async () => {
    const existing = await prisma.manufacturingSheet.findUnique({
      where: { id },
      include: { subAssemblies: true, operations: true, outsourced: true, boq: true }
    })
    if (!existing) throw new Error("Manufacturing Sheet not found");

    const { subAssemblies, operations, outsourced, boq, ...header } = data

    // Delete existing relation children
    await prisma.$transaction([
      prisma.subAssemblyReference.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.manufacturingOperation.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.outsourcedServiceItem.deleteMany({ where: { manufacturingSheetId: id } }),
      prisma.bOQItem.deleteMany({ where: { manufacturingSheetId: id } }),
    ])

    // Update manufacturing sheet header & create new children
    const result = await prisma.manufacturingSheet.update({
      where: { id },
      data: {
        revision: header.revision !== undefined ? header.revision : existing.revision,
        itemMasterId: header.itemMasterId || existing.itemMasterId,
        isBoughtProduct: header.isBoughtProduct !== undefined ? header.isBoughtProduct : existing.isBoughtProduct,
        reasonForUpdate: header.reasonForUpdate || null,
        subAssemblies: { create: subAssemblies || [] },
        operations: { create: operations || [] },
        outsourced: { create: outsourced || [] },
        boq: { create: boq || [] }
      }
    })

    // Audit Logging
    await logActivity({
      entityId: id,
      entityType: "MANUFACTURING_SHEET",
      action: "UPDATED",
      details: \`Updated Manufacturing Sheet #\${existing.sheetNumber} (Rev \${result.revision})\`,
      userId: (session.user as any)?.id,
      userName: session.user?.name || session.user?.email || "System User"
    })

    // Cost calculation sync
    const STANDARD_HOURLY_RATE = 50
    const laborCost = (operations || []).reduce((sum: number, op: any) => 
      sum + (Number(op.qtyPerUnit) || 0) * STANDARD_HOURLY_RATE, 0)

    const boqItemIds = (boq || []).map((b: any) => b.itemMasterId).filter(Boolean)
    const boqItemMasters = await prisma.itemMaster.findMany({ 
      where: { isDeleted: false, id: { in: boqItemIds } }
    })
    const materialCost = (boq || []).reduce((sum: number, b: any) => {
      const item = boqItemMasters.find(im => im.id === b.itemMasterId)
      return sum + (Number(b.qty) || 0) * (item?.totalCost || 0)
    }, 0)

    const outsourcedIds = (outsourced || []).map((o: any) => o.itemMasterId).filter(Boolean)
    const outsourcedMasters = await prisma.itemMaster.findMany({ 
      where: { isDeleted: false, id: { in: outsourcedIds } }
    })
    const outsourcedCost = (outsourced || []).reduce((sum: number, o: any) => {
      const item = outsourcedMasters.find(im => im.id === o.itemMasterId)
      return sum + (item?.totalCost || 0)
    }, 0)

    const totalManufacturingCost = laborCost + materialCost + outsourcedCost
    await prisma.itemMaster.update({
      where: { id: header.itemMasterId || existing.itemMasterId },
      data: { totalCost: totalManufacturingCost }
    })

    revalidatePath("/dashboard/product-builder")
    revalidatePath("/dashboard/item-master")
    revalidatePath(\`/dashboard/item-master/\${header.itemMasterId || existing.itemMasterId}\`)

    return result
  }, "Failed to update manufacturing sheet")
}
`;

if (!actionContent.includes('export async function updateManufacturingSheet')) {
  actionContent += updateFunction;
  fs.writeFileSync(actionPath, actionContent, 'utf8');
  console.log('✓ Added updateManufacturingSheet and logActivity to product-builder.ts');
}
