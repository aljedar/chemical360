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
import { 
  RefreshCw, 
  Search, 
  Package, 
  Plus,
  Minus,
  Check,
  Loader2,
  AlertCircle,
  History,
  ArrowRight,
  Boxes,
  XCircle,
  CheckCircle2,
  X
} from "lucide-react"
import { toast } from "sonner"
import { processAdjustment, getInventoryRegistry } from "@/app/actions/inventory"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function StockAdjustmentDialog({ customTrigger, employees = [] }: { customTrigger?: React.ReactNode, employees?: { id: string, name: string, employeeCode: string, department: string }[] }) {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [loading, setLoading] = React.useState(false)
  const [inventory, setInventory] = React.useState<any[]>([])
  const [adjNumber, setAdjNumber] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const [issuedBy, setIssuedBy] = React.useState("")
  const [selectedItems, setSelectedItems] = React.useState<any[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")

  React.useEffect(() => {
    if (open) {
      setAdjNumber(`STADJ/${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`)
      getInventoryRegistry().then(setInventory)
    }
  }, [open])

  const filteredInventory = inventory.filter(item => 
    item.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.description.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSelectItem = (item: any) => {
    const exists = selectedItems.find(i => i.id === item.id)
    if (exists) {
      toast.error("Item already added to adjustment list")
      return
    }

    setSelectedItems(prev => [
      ...prev,
      {
        id: item.id,
        code: item.code,
        description: item.description,
        batchNumber: item.batches?.[0]?.batchNumber || "NEW",
        currentQty: item.totalQuantity || 0,
        adjQty: 0,
        batches: item.batches || []
      }
    ])
    setStep(2)
  }

  const handleSubmit = async () => {
    if (!issuedBy || !remarks) {
      toast.error("Issuer and Remarks are required")
      return
    }
    if (selectedItems.length === 0) {
      toast.error("At least one item is required")
      return
    }

    setLoading(true)
    try {
       const result = await processAdjustment({
         adjNumber,
         remarks,
         issuedBy,
         items: selectedItems.map(i => ({
           itemId: i.id,
           batchNumber: i.batchNumber,
           quantity: Number(i.adjQty)
         }))
       })

       if (result.success) {
         toast.success("Stock Adjusted Successfully")
         setOpen(false)
         setStep(1)
         setSelectedItems([])
         setRemarks("")
         setIssuedBy("")
       } else {
         toast.error(result.error || "Failed to adjust stock")
       }
    } catch (error) {
       console.error("Adjustment Submit Error:", error)
       toast.error("A network error occurred. Please try again.")
    } finally {
       setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button variant="ghost">Adjust Stock</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Stock Adjustment</DialogTitle>
          <DialogDescription>Manual inventory correction</DialogDescription>
        </DialogHeader>
        
        <div className="bg-amber-600 p-8 text-white flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-white/20 flex items-center justify-center shadow-lg shadow-black/10 border border-white/10">
                 <RefreshCw className="h-6 w-6" />
              </div>
              <div>
                 <h2 className="text-xl font-black tracking-tight uppercase">Stock Adjustment</h2>
                 <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mt-1">Manual Inventory Correction</p>
              </div>
           </div>
           <div className="flex items-center gap-2">
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 1 ? "bg-white" : "bg-white/10")} />
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 2 ? "bg-white" : "bg-white/10")} />
           </div>
        </div>

        <div className="p-10 max-h-[70vh] overflow-y-auto">
           {step === 1 ? (
              <div className="space-y-6">
                 <div className="flex items-center justify-between mb-8">
                    <div>
                       <h3 className="text-lg font-black text-slate-900 tracking-tight">Select Items to Adjust</h3>
                       <p className="text-xs text-slate-400 font-medium">Browse the material registry to initiate corrections.</p>
                    </div>
                    <div className="relative w-64">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                       <Input 
                         value={searchQuery}
                         onChange={(e) => setSearchQuery(e.target.value)}
                         className="pl-10 rounded-xl h-10 bg-slate-50 border-slate-100 text-[11px] font-bold" 
                         placeholder="Search Materials..." 
                       />
                    </div>
                 </div>

                 <div className="grid grid-cols-1 gap-3">
                    {filteredInventory.map((item) => (
                       <button 
                         key={item.id}
                         onClick={() => handleSelectItem(item)}
                         className="flex items-center justify-between p-5 rounded-3xl border border-slate-100 bg-white hover:border-amber-200 hover:bg-amber-50/30 transition-all text-left group"
                       >
                          <div className="flex items-center gap-5 min-w-0">
                             <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0 font-black text-[10px]">
                                ADJ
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
                             <ArrowRight className="h-4 w-4 text-slate-200 group-hover:text-amber-500 group-hover:translate-x-1 transition-all" />
                          </div>
                       </button>
                    ))}
                    {filteredInventory.length === 0 && (
                       <div className="py-20 text-center">
                          <Boxes className="h-12 w-12 text-slate-100 mx-auto mb-4" />
                          <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Registry Empty</p>
                       </div>
                    )}
                 </div>
              </div>
           ) : (
              <div className="space-y-8">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8 rounded-3xl bg-amber-50/50 border border-amber-100">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-amber-900/40 ml-1">Adjustment Ref</Label>
                       <Input value={adjNumber} readOnly className="rounded-xl h-12 bg-white border-amber-100 font-black text-xs text-amber-700" />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-amber-900/40 ml-1">Issued By</Label>
                       <Select value={issuedBy} onValueChange={setIssuedBy}>
                         <SelectTrigger className="rounded-xl h-12 bg-white border-amber-100 font-bold text-xs">
                           <SelectValue placeholder="Select Employee..." />
                         </SelectTrigger>
                         <SelectContent>
                           {employees.map(emp => (
                             <SelectItem key={emp.id} value={emp.name}>{emp.name}</SelectItem>
                           ))}
                         </SelectContent>
                       </Select>
                    </div>
                    <div className="col-span-2 space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-amber-900/40 ml-1">Reason / Remarks</Label>
                       <Input 
                         value={remarks}
                         onChange={(e) => setRemarks(e.target.value)}
                         placeholder="e.g., Monthly count discrepancy, Lost material..." 
                         className="rounded-xl h-12 bg-white border-amber-100 font-bold text-xs" 
                       />
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-6">
                       <History className="h-5 w-5 text-amber-600" />
                       <h3 className="text-lg font-black text-slate-900 tracking-tight">Adjustment Lines</h3>
                    </div>

                    <div className="space-y-3">
                       {selectedItems.map((item, idx) => (
                          <div key={idx} className="p-6 rounded-3xl border border-slate-100 bg-white shadow-sm flex items-center justify-between gap-6">
                             <div className="flex items-center gap-5 flex-1 min-w-0">
                                <div className="h-12 w-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 font-black text-xs shrink-0">
                                   ADJ
                                </div>
                                <div className="flex flex-col min-w-0">
                                   <span className="text-xs font-black text-slate-900 tracking-tight">{item.code}</span>
                                   <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate">{item.description}</span>
                                </div>
                             </div>

                             <div className="w-40 space-y-1.5">
                                <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Assign Batch</Label>
                                <Select value={item.batchNumber} onValueChange={(v) => {
                                   const newItems = [...selectedItems]
                                   newItems[idx].batchNumber = v
                                   setSelectedItems(newItems)
                                }}>
                                   <SelectTrigger className="h-10 rounded-xl border-slate-100 font-black text-[10px] text-amber-600 bg-amber-50/30">
                                      <SelectValue />
                                   </SelectTrigger>
                                   <SelectContent>
                                      <SelectItem value="NEW">New Batch</SelectItem>
                                      {item.batches.filter((b: any) => b.batchNumber && b.batchNumber.trim() !== '').map((b: any) => (
                                         <SelectItem key={b.batchNumber} value={b.batchNumber}>{b.batchNumber}</SelectItem>
                                      ))}
                                   </SelectContent>
                                </Select>
                             </div>

                             <div className="w-32 space-y-1.5 text-center">
                                <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Current</Label>
                                <div className="h-10 flex items-center justify-center font-black text-slate-400 text-sm">{item.currentQty}</div>
                             </div>

                             <div className="w-32 space-y-1.5">
                                <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Delta (+/-)</Label>
                                <Input 
                                  type="number"
                                  value={item.adjQty}
                                  onChange={(e) => {
                                     const newItems = [...selectedItems]
                                     newItems[idx].adjQty = e.target.value
                                     setSelectedItems(newItems)
                                  }}
                                  className="h-10 rounded-xl border-slate-200 text-center font-black text-xs"
                                />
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
                             <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No items selected for adjustment</p>
                             <Button variant="link" onClick={() => setStep(1)} className="text-amber-600 text-[10px] font-black uppercase mt-2 tracking-widest">Browse Registry</Button>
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
                      disabled={loading}
                      className="flex-1 rounded-2xl h-14 bg-amber-600 hover:bg-amber-700 text-white font-black uppercase text-[12px] tracking-[0.2em] shadow-xl shadow-amber-900/20 border-0 gap-3"
                    >
                       {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                       Finalize Adjustment
                    </Button>
                 </div>
              </div>
           )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
