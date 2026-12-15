"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { 
  Minus, 
  Search, 
  Package, 
  Hash, 
  Check, 
  User,
  FileText,
  Boxes,
  Loader2,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Building
} from "lucide-react"
import { toast } from "sonner"
import { processMIN, getInventoryRegistry } from "@/app/actions/inventory"
import { getActiveJobOrders } from "@/app/actions/job-order"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function MINProcessDialog({ customTrigger, employees = [] }: { customTrigger?: React.ReactNode, employees?: { id: string, name: string, employeeCode: string, department: string }[] }) {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [loading, setLoading] = React.useState(false)
  const [inventory, setInventory] = React.useState<any[]>([])
  const [jobOrders, setJobOrders] = React.useState<any[]>([])
  
  const [minNumber] = React.useState(`RCC/MIN/${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`)
  const [linkType, setLinkType] = React.useState<"JO" | "MRO">("JO")
  const [linkId, setLinkId] = React.useState("")
  const [requestedBy, setRequestedBy] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  
  const [selectedItems, setSelectedItems] = React.useState<any[]>([])

  React.useEffect(() => {
    if (open) {
      getInventoryRegistry().then(setInventory)
      getActiveJobOrders().then(setJobOrders)
    }
  }, [open])

  const addItemToMIN = (item: any) => {
    if (item.totalQuantity <= 0) {
      toast.error("No stock available for this item")
      return
    }
    
    // Default to the first batch with a valid non-empty batchNumber
    const validBatches = item.batches.filter((b: any) => b.batchNumber && b.batchNumber.trim() !== '')
    const firstBatch = validBatches[0] || item.batches[0]
    
    setSelectedItems(prev => [
      ...prev,
      {
        id: item.id,
        code: item.code,
        description: item.description,
        batchNumber: firstBatch?.batchNumber?.trim() || 'BATCH-1',
        available: firstBatch?.quantityRemaining ?? 0,
        quantity: 1,
        batches: item.batches
      }
    ])
    setStep(2)
  }

  const handleBatchChange = (idx: number, batchNumber: string) => {
    const item = selectedItems[idx]
    const batch = item.batches.find((b: any) => b.batchNumber === batchNumber)
    const newItems = [...selectedItems]
    newItems[idx].batchNumber = batchNumber
    newItems[idx].available = batch.quantityRemaining
    setSelectedItems(newItems)
  }

  const handleSubmit = async () => {
    if (!requestedBy) {
      toast.error("Requested by is required")
      return
    }
    if (selectedItems.length === 0) {
      toast.error("At least one item is required")
      return
    }

    setLoading(true)
    try {
       const result = await processMIN({
         minNumber,
         linkType,
         linkId,
         requestedBy,
         remarks,
         items: selectedItems.map(i => ({
           itemId: i.id,
           batchNumber: i.batchNumber,
           quantity: Number(i.quantity)
         }))
       })

       if (result.success) {
         toast.success("Material Issue Notice Created Successfully")
         setOpen(false)
         setStep(1)
         setSelectedItems([])
         setLinkId("")
         setRequestedBy("")
         setRemarks("")
       } else {
         toast.error(result.error || "Failed to process MIN")
       }
    } catch (error) {
       console.error("MIN Submit Error:", error)
       toast.error("A network error occurred. Please try again.")
    } finally {
       setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button variant="outline">Issue Stock (MIN)</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Material Issue Notice</DialogTitle>
          <DialogDescription>Process material release and issuance</DialogDescription>
        </DialogHeader>
        <div className="bg-rose-900 p-8 text-white flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-rose-500/20 flex items-center justify-center shadow-lg shadow-black/20 border border-white/10">
                 <Minus className="h-6 w-6" />
              </div>
              <div>
                 <h2 className="text-xl font-black tracking-tight uppercase">Material Issue Notice</h2>
                 <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mt-1">Material Release Protocol</p>
              </div>
           </div>
           <div className="flex items-center gap-2">
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 1 ? "bg-rose-500" : "bg-white/10")} />
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 2 ? "bg-rose-500" : "bg-white/10")} />
           </div>
        </div>

        <div className="p-10 max-h-[70vh] overflow-y-auto">
           {step === 1 ? (
              <div className="space-y-6">
                 <div className="flex items-center justify-between mb-8">
                    <div>
                       <h3 className="text-lg font-black text-slate-900 tracking-tight">Select Items from Stock</h3>
                       <p className="text-xs text-slate-400 font-medium">Browse the inventory registry to select materials for release.</p>
                    </div>
                    <div className="relative w-64">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                       <Input className="pl-10 rounded-xl h-10 bg-slate-50 border-slate-100 text-[11px] font-bold" placeholder="Search Materials..." />
                    </div>
                 </div>

                 <div className="grid grid-cols-1 gap-3">
                    {inventory.map((item) => (
                       <button 
                         key={item.id}
                         onClick={() => addItemToMIN(item)}
                         disabled={item.totalQuantity <= 0}
                         className={cn(
                           "flex items-center justify-between p-5 rounded-3xl border transition-all text-left group",
                           item.totalQuantity <= 0 ? "bg-slate-50 border-slate-100 opacity-60 grayscale cursor-not-allowed" : "bg-white border-slate-100 hover:border-rose-200 hover:bg-rose-50/30"
                         )}
                       >
                          <div className="flex items-center gap-5 min-w-0">
                             <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0 font-black text-[10px]">
                                ST
                             </div>
                             <div className="flex flex-col min-w-0">
                                <span className="text-xs font-black text-slate-900 tracking-tight">{item.code}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate">{item.description}</span>
                             </div>
                          </div>
                          <div className="flex items-center gap-6">
                             <div className="flex flex-col items-end">
                                <span className="text-sm font-black text-slate-900">{item.totalQuantity}</span>
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-tighter">{item.unit || 'PCS'}</span>
                             </div>
                             <ArrowRight className="h-4 w-4 text-slate-200 group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
                          </div>
                       </button>
                    ))}
                    {inventory.length === 0 && (
                       <div className="py-20 text-center">
                          <Boxes className="h-12 w-12 text-slate-100 mx-auto mb-4" />
                          <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Inventory Empty</p>
                       </div>
                    )}
                 </div>
              </div>
           ) : (
              <div className="space-y-8">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8 rounded-3xl bg-slate-50 border border-slate-100">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">MIN Reference</Label>
                       <Input 
                         value={minNumber || ""} 
                         disabled 
                         className="rounded-xl h-12 bg-slate-100 border-slate-200 font-black text-xs text-rose-500 cursor-not-allowed opacity-100" 
                       />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Link Destination</Label>
                       <div className="flex gap-2">
                          <Select value={linkType} onValueChange={(v: any) => setLinkType(v)}>
                             <SelectTrigger className="w-32 rounded-xl h-12 border-slate-200 font-black text-[10px] uppercase">
                                <SelectValue />
                             </SelectTrigger>
                             <SelectContent>
                                <SelectItem value="JO">Job Order</SelectItem>
                                <SelectItem value="MRO">MRO</SelectItem>
                             </SelectContent>
                          </Select>
                          {linkType === "JO" ? (
                            <Select value={linkId} onValueChange={setLinkId}>
                              <SelectTrigger className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs flex-1">
                                <SelectValue placeholder="Select Job Order..." />
                              </SelectTrigger>
                              <SelectContent>
                                {jobOrders.map((jo) => (
                                  <SelectItem key={jo.id} value={jo.jobOrderNumber || jo.id}>
                                    {jo.jobOrderNumber || jo.id}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input 
                              placeholder="Enter Destination..."
                              value={linkId}
                              onChange={(e) => setLinkId(e.target.value)}
                              className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs flex-1" 
                            />
                          )}
                       </div>
                    </div>
                     <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Requested By</Label>
                       <Select value={requestedBy} onValueChange={setRequestedBy}>
                         <SelectTrigger className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs">
                           <SelectValue placeholder="Select Employee..." />
                         </SelectTrigger>
                         <SelectContent>
                           {employees.map(emp => (
                             <SelectItem key={emp.id} value={emp.name}>{emp.name}</SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks</Label>
                       <Input 
                         value={remarks}
                         onChange={(e) => setRemarks(e.target.value)}
                         placeholder="Additional info..." 
                         className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs" 
                       />
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-6">
                       <ShieldCheck className="h-5 w-5 text-rose-600" />
                       <h3 className="text-lg font-black text-slate-900 tracking-tight">Material Release Items</h3>
                    </div>

                    <div className="space-y-3">
                       {selectedItems.map((item, idx) => (
                          <div key={idx} className="p-6 rounded-3xl border border-slate-100 bg-white shadow-sm flex items-center justify-between gap-6">
                             <div className="flex items-center gap-5 flex-1 min-w-0">
                                <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 font-black text-xs shrink-0">
                                   MIN
                                </div>
                                <div className="flex flex-col min-w-0">
                                   <span className="text-xs font-black text-slate-900 tracking-tight">{item.code}</span>
                                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate">{item.description}</span>
                                </div>
                             </div>
                             
                             <div className="w-48 space-y-1.5">
                                <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Select Batch</Label>
                                <Select value={item.batchNumber} onValueChange={(v) => handleBatchChange(idx, v)}>
                                   <SelectTrigger className="h-10 rounded-xl border-slate-100 font-black text-[10px] text-amber-600 bg-amber-50/30">
                                      <SelectValue />
                                   </SelectTrigger>
                                   <SelectContent>
                                      {item.batches.filter((b: any) => b.batchNumber && b.batchNumber.trim() !== '').map((b: any) => (
                                         <SelectItem key={b.batchNumber} value={b.batchNumber}>
                                            {b.batchNumber} ({b.quantityRemaining} available)
                                         </SelectItem>
                                      ))}
                                   </SelectContent>
                                </Select>
                             </div>

                             <div className="w-32 space-y-1.5">
                                <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Quantity</Label>
                                <div className="relative">
                                   <Input 
                                     type="number"
                                     value={item.quantity}
                                     onChange={(e) => {
                                        const newItems = [...selectedItems]
                                        newItems[idx].quantity = e.target.value
                                        setSelectedItems(newItems)
                                     }}
                                     className="h-10 rounded-xl border-slate-200 text-center font-black text-xs"
                                   />
                                   {item.quantity > item.available && (
                                      <div className="absolute -top-1 -right-1">
                                         <AlertCircle className="h-4 w-4 text-rose-500 fill-white" />
                                      </div>
                                   )}
                                </div>
                             </div>

                             <Button 
                               variant="ghost" 
                               size="icon" 
                               onClick={() => setSelectedItems(prev => prev.filter((_, i) => i !== idx))}
                               className="h-10 w-10 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50"
                             >
                                <X className="h-4 w-4" />
                             </Button>
                          </div>
                       ))}
                       {selectedItems.length === 0 && (
                          <div className="py-12 border-2 border-dashed border-slate-100 rounded-[2rem] text-center">
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No items selected for release</p>
                             <Button variant="link" onClick={() => setStep(1)} className="text-[#17686F] text-[10px] font-black uppercase mt-2 tracking-widest">Browse Stock Registry</Button>
                          </div>
                       )}
                    </div>
                 </div>

                 <div className="pt-10 flex items-center gap-4 border-t border-slate-50">
                    <Button 
                      variant="ghost" 
                      onClick={() => setStep(1)}
                      className="rounded-2xl h-14 px-8 text-[10px] font-black uppercase tracking-widest text-slate-400"
                    >
                       Add More Items
                    </Button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={loading || selectedItems.some(i => Number(i.quantity) > i.available)}
                      className="flex-1 rounded-2xl h-14 bg-rose-600 hover:bg-rose-700 text-white font-black uppercase text-[12px] tracking-[0.2em] shadow-xl shadow-rose-900/20 border-0 gap-3"
                    >
                       {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ShieldCheck className="h-5 w-5" />}
                       Finalize Material Release
                    </Button>
                 </div>
              </div>
           )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

function X({ className }: any) {
   return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
}
