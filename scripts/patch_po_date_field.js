const fs = require('fs');

// 1. Update src/app/actions/procurement.ts to handle optional `date` parameter
const procPath = 'src/app/actions/procurement.ts';
let procContent = fs.readFileSync(procPath, 'utf8').replace(/\r\n/g, '\n');

// In createPurchaseOrder
const createOldSig = `export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId?: string
  type?: string`;

const createNewSig = `export async function createPurchaseOrder(data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  date?: string`;

if (procContent.includes(createOldSig)) {
  procContent = procContent.replace(createOldSig, createNewSig);
}

// In createPurchaseOrder data payload
const createOldData = `      const newPO = await tx.purchaseOrder.create({
        data: {
          poNumber,
          supplierId: data.supplierId,`;

const createNewData = `      const newPO = await tx.purchaseOrder.create({
        data: {
          poNumber,
          createdAt: data.date ? new Date(data.date) : new Date(),
          supplierId: data.supplierId,`;

if (procContent.includes(createOldData)) {
  procContent = procContent.replace(createOldData, createNewData);
}

// In updatePurchaseOrder
const updateOldSig = `export async function updatePurchaseOrder(id: string, data: {
  supplierId: string
  jobOrderId?: string
  type?: string`;

const updateNewSig = `export async function updatePurchaseOrder(id: string, data: {
  supplierId: string
  jobOrderId?: string
  type?: string
  date?: string`;

if (procContent.includes(updateOldSig)) {
  procContent = procContent.replace(updateOldSig, updateNewSig);
}

// In updatePurchaseOrder data payload
const updateOldData = `      await tx.purchaseOrder.update({
        where: { id },
        data: {
          supplierId: data.supplierId,`;

const updateNewData = `      await tx.purchaseOrder.update({
        where: { id },
        data: {
          ...(data.date ? { createdAt: new Date(data.date) } : {}),
          supplierId: data.supplierId,`;

if (procContent.includes(updateOldData)) {
  procContent = procContent.replace(updateOldData, updateNewData);
}

fs.writeFileSync(procPath, procContent, 'utf8');
console.log('✓ Successfully updated procurement.ts to handle PO Date editing');

// 2. Update src/components/procurement/purchase-order-form.tsx
const formPath = 'src/components/procurement/purchase-order-form.tsx';
let formContent = fs.readFileSync(formPath, 'utf8').replace(/\r\n/g, '\n');

// Import CalendarIcon if not present
if (!formContent.includes('Calendar as CalendarIcon')) {
  formContent = formContent.replace(
    'import { PlusCircle, Trash2',
    'import { Calendar as CalendarIcon, PlusCircle, Trash2'
  );
}

// Add date to formSchema
formContent = formContent.replace(
  '  supplierId: z.string().min(1, "Select a supplier"),',
  '  supplierId: z.string().min(1, "Select a supplier"),\n  date: z.string().optional(),'
);

// Add date to defaultValues
formContent = formContent.replace(
  '      supplierId: initialData?.supplierId || "",',
  '      supplierId: initialData?.supplierId || "",\n      date: initialData?.createdAt ? new Date(initialData.createdAt).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],'
);

// Add PO Date UI field in Box 3
const box3Old = `<div className="grid grid-cols-1 md:grid-cols-3 gap-8">`;
const box3New = `<div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                   <div className="space-y-4">
                      <div className="flex items-center gap-4">
                         <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                            <CalendarIcon className="h-4 w-4" />
                         </div>
                         <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">PO Date</span>
                      </div>
                      <input type="date" {...form.register("date")} className={inputStyle + " w-full h-14 rounded-2xl bg-slate-50 border-0 font-bold text-xs text-[#1D3534] px-4"} />
                   </div>`;

if (formContent.includes(box3Old)) {
  formContent = formContent.replace(box3Old, box3New);
}

fs.writeFileSync(formPath, formContent, 'utf8');
console.log('✓ Successfully added PO Date picker field to purchase-order-form.tsx');
