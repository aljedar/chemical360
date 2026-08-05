const fs = require('fs');

const dialogPath = 'src/components/product-builder/new-sheet-dialog.tsx';
let dialogContent = fs.readFileSync(dialogPath, 'utf8').replace(/\r\n/g, '\n');

// 1. Add imports for updateManufacturingSheet and ActivityTimeline
const oldImport = `import { getProducts, getServices, getBOQItems, getNextSheetNumber, createManufacturingSheet, getManufacturingSheet } from "@/app/actions/product-builder"`;
const newImport = `import { getProducts, getServices, getBOQItems, getNextSheetNumber, createManufacturingSheet, updateManufacturingSheet, getManufacturingSheet } from "@/app/actions/product-builder"\nimport { ActivityTimeline } from "@/components/activity-timeline"`;

if (dialogContent.includes(oldImport)) {
  dialogContent = dialogContent.replace(oldImport, newImport);
}

// 2. Update onSubmit to handle editId vs create
const oldSubmit = `  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      await createManufacturingSheet(values)
      toast.success("Manufacturing Sheet saved successfully")
      setOpen(false)
      form.reset()
      router.refresh()
    } catch (err: any) {
      toast.error("Failed to save Manufacturing Sheet")
    }
  }`;

const newSubmit = `  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      if (editId) {
        await updateManufacturingSheet(editId, values)
        toast.success("Manufacturing Sheet updated successfully")
      } else {
        await createManufacturingSheet(values)
        toast.success("Manufacturing Sheet created successfully")
      }
      setOpen(false)
      form.reset()
      router.refresh()
    } catch (err: any) {
      toast.error(err?.message || "Failed to save Manufacturing Sheet")
    }
  }`;

if (dialogContent.includes(oldSubmit)) {
  dialogContent = dialogContent.replace(oldSubmit, newSubmit);
}

// 3. Add ActivityTimeline inside the dialog content when editId is present
const boqTarget = `            {/* FOOTER ACTIONS */}`;
const activitySection = `            {/* ACTIVITY TIMELINE HISTORY */}
            {editId && (
              <div className="px-12 py-8 bg-slate-50 border-t border-slate-100">
                <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                  <h4 className="text-xs font-black uppercase tracking-widest text-[#1D3534] mb-4">Sheet Change History & Activity Timeline</h4>
                  <ActivityTimeline entityId={editId} />
                </div>
              </div>
            )}

            {/* FOOTER ACTIONS */}`;

if (dialogContent.includes(boqTarget) && !dialogContent.includes('ActivityTimeline entityId={editId}')) {
  dialogContent = dialogContent.replace(boqTarget, activitySection);
}

fs.writeFileSync(dialogPath, dialogContent, 'utf8');
console.log('✓ Successfully updated new-sheet-dialog.tsx with updateManufacturingSheet and ActivityTimeline');
