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
  AlertTriangle,
  History
} from "lucide-react"
import { toast } from "sonner"
import { processAdjustment, getInventoryRegistry } from "@/app/actions/inventory"
import { cn } from "@/lib/utils"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export function StockAdjustmentDialog({ customTrigger }: { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [inventory, setInventory] = React.useState<any[]>([])
  const [adjNumber, setAdjNumber] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
  const [issuedBy, setIssuedBy] = React.useState("")
  const [items, setItems] = React.useState<any[]>([])

  React.useEffect(() => {
    setAdjNumber(`STADJ/${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`)
    if (open) {
      getInventoryRegistry().then(setInventory)
    }
  }, [open])

  const handleAddItem = (itemId: string) => {
    const item = inventory.find(i => i.id === itemId)
    if (!item) return
    
    setItems(prev => [
      ...prev,
      {
        itemId: item.id,
        code: item.code,
        description: item.description,
        batchNumber: item.batches[0]?.batchNumber || "",
        quantity: 0,
        batches: item.batches
      }
    ])
  }

  const handleSubmit = async () => {
    if (!issuedBy || !remarks) {
      toast.error("Issuer and Remarks are required")
      return
    }
    if (items.length === 0) {
      toast.error("At least one item is required")
      return
    }

    // Validate quantities
    for (const item of items) {
       const qty = Number(item.quantity)
       if (isNaN(qty) || !item.quantity) {
          toast.error(`Invalid quantity for item ${item.code}`)
          return
       }
    }

    setLoading(true)
    try {
       const result = await processAdjustment({
         adjNumber,
         remarks,
         issuedBy,
         items: items.map(i => ({
           itemId: i.itemId,
           batchNumber: i.batchNumber,
           quantity: Number(i.quantity)
         }))
       })

       if (result.success) {
         toast.success("Stock Adjusted Successfully")
         setOpen(false)
         setItems([])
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
      <DialogContent className="max-w-3xl bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Stock Adjustment</DialogTitle>
          <DialogDescription>Manual inventory correction and adjustment</DialogDescription>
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
        </div>

        <div className="p-10 max-h-[70vh] overflow-y-auto">
           <div className="space-y-8">
              <div className="grid grid-cols-2 gap-6 p-8 rounded-3xl bg-amber-50/50 border border-amber-100">
                 <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-amber-900/40 ml-1">Adjustment Ref</Label>
                    <Input value={adjNumber} readOnly className="rounded-xl h-12 bg-white border-amber-100 font-black text-xs text-amber-700" />
                 </div>
                 <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-amber-900/40 ml-1">Issued By</Label>
                    <Input 
                      value={issuedBy}
                      onChange={(e) => setIssuedBy(e.target.value)}
                      placeholder="Enter Name..." 
                      className="rounded-xl h-12 bg-white border-amber-100 font-bold text-xs" 
                    />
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
                 <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                       <History className="h-5 w-5 text-amber-600" />
                       <h3 className="text-lg font-black text-slate-900 tracking-tight">Adjustment Lines</h3>
                    </div>
                    <Select value="none" onValueChange={(v) => {
                       if (v !== "none") handleAddItem(v)
                    }}>
                       <SelectTrigger className="w-64 rounded-xl h-10 border-slate-200 text-[10px] font-black uppercase tracking-widest">
                          <Plus className="h-4 w-4 mr-2" /> Add Material Line
                       </SelectTrigger>
                       <SelectContent>
                          <SelectItem value="none" className="hidden">Add Material Line</SelectItem>
                          {inventory.map(i => (
                             <SelectItem key={i.id} value={i.id}>{i.code} - {i.description}</SelectItem>
                          ))}
                       </SelectContent>
                    </Select>
                 </div>

                 <div className="space-y-3">
                    {items.map((item, idx) => (
                       <div key={idx} className="p-6 rounded-3xl border border-slate-100 bg-white shadow-sm flex items-center justify-between gap-6">
                          <div className="flex flex-col flex-1 min-w-0">
                             <span className="text-xs font-black text-slate-900 tracking-tight">{item.code}</span>
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate">{item.description}</span>
                          </div>

                          <div className="w-40 space-y-1.5">
                             <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Batch (Optional)</Label>
                             <Select value={item.batchNumber || "none"} onValueChange={(v) => {
                                const newItems = [...items]
                                newItems[idx].batchNumber = v === "none" ? "" : v
                                setItems(newItems)
                             }}>
                                <SelectTrigger className="h-10 rounded-xl border-slate-100 font-black text-[10px] text-amber-600">
                                   <SelectValue placeholder="No Batch" />
                                </SelectTrigger>
                                <SelectContent>
                                   <SelectItem value="none">No Batch</SelectItem>
                                   {item.batches?.map((b: any) => (
                                      <SelectItem key={b.batchNumber} value={b.batchNumber}>{b.batchNumber}</SelectItem>
                                   ))}
                                </SelectContent>
                             </Select>
                          </div>

                          <div className="w-32 space-y-1.5">
                             <Label className="text-[8px] font-black uppercase tracking-widest text-slate-400 ml-1">Delta Qty (+/-)</Label>
                             <div className="relative">
                                <Input 
                                  type="number"
                                  value={item.quantity}
                                  onChange={(e) => {
                                     const newItems = [...items]
                                     newItems[idx].quantity = e.target.value
                                     setItems(newItems)
                                  }}
                                  className="h-10 rounded-xl border-slate-200 text-center font-black text-xs"
                                />
                             </div>
                          </div>

                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => setItems(prev => prev.filter((_, i) => i !== idx))}
                            className="h-10 w-10 rounded-xl text-slate-300 hover:text-rose-500 hover:bg-rose-50"
                          >
                             <X className="h-4 w-4" />
                          </Button>
                       </div>
                    ))}
                    {items.length === 0 && (
                       <div className="py-12 border-2 border-dashed border-slate-100 rounded-[2rem] text-center">
                          <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No adjustment lines added</p>
                       </div>
                    )}
                 </div>
              </div>

              <div className="pt-10 flex items-center gap-4 border-t border-slate-50">
                 <Button 
                   variant="ghost" 
                   onClick={() => setOpen(false)}
                   className="rounded-2xl h-14 px-8 text-[10px] font-black uppercase tracking-widest text-slate-400"
                 >
                    Cancel
                 </Button>
                 <Button 
                   onClick={handleSubmit}
                   disabled={loading}
                   className="flex-1 rounded-2xl h-14 bg-amber-600 hover:bg-amber-700 text-white font-black uppercase text-[12px] tracking-[0.2em] shadow-xl shadow-amber-900/20 border-0 gap-3"
                 >
                    {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <RefreshCw className="h-5 w-5" />}
                    Process Adjustment
                 </Button>
              </div>
           </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function X({ className }: any) {
   return <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
}
