"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
  Plus, 
  Search, 
  Package, 
  Hash, 
  Check, 
  Link as LinkIcon, 
  Truck,
  FileText,
  Boxes,
  Loader2,
  CheckCircle2,
  ChevronRight
} from "lucide-react"
import { toast } from "sonner"
import { processGRN } from "@/app/actions/inventory"
import { cn } from "@/lib/utils"

interface PurchaseOrder {
  id: string
  poNumber: string
  supplier: { name: string }
  type: string
  jobOrder?: { quotation: { enquiry: { enquiryNumber: string } } } | null
  items: {
    id: string
    description: string
    unit: string
    qty: number
    receivedQty: number
    itemMasterId?: string | null
  }[]
}

export function GRNProcessDialog({ customTrigger }: { customTrigger?: React.ReactNode }) {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [pos, setPos] = React.useState<PurchaseOrder[]>([])
  const [loading, setLoading] = React.useState(false)
  const [selectedPO, setSelectedPO] = React.useState<PurchaseOrder | null>(null)
  const [invoiceNumber, setInvoiceNumber] = React.useState("")
  const [grnNumber, setGrnNumber] = React.useState(`JSF/GRN/${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`)
  const [items, setItems] = React.useState<any[]>([])
  const [searchQuery, setSearchQuery] = React.useState("")

  const fetchPOs = async (query?: string) => {
    setLoading(true)
    try {
      const url = `/api/purchase-orders?status=APPROVED${query ? `&q=${query}` : ''}`
      const response = await fetch(url)
      const data = await response.json()
      setPos(data)
    } catch (error) {
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    if (open && step === 1) {
      fetchPOs(searchQuery)
    }
  }, [open, step, searchQuery])

  const handleSelectPO = (po: PurchaseOrder) => {
    setSelectedPO(po)
    setItems(po.items.map(i => ({
      poItemId: i.id,
      description: i.description,
      qtyPurchased: i.qty,
      qtyReceived: i.qty - i.receivedQty,
      batchId: "",
      addToStock: true,
      itemId: i.itemMasterId || "item-1" // Fallback
    })))
    setStep(2)
  }

  const handleSubmit = async () => {
    if (!invoiceNumber) {
      toast.error("Invoice number is required")
      return
    }

    setLoading(true)
    try {
       const result = await processGRN({
         grnNumber,
         poId: selectedPO!.id,
         invoiceNumber,
         items: items.map(i => ({
           poItemId: i.poItemId,
           itemId: i.itemId,
           qtyReceived: Number(i.qtyReceived),
           batchNumber: i.batchId,
           addToStock: i.addToStock
         }))
       })

       if (result.success) {
         toast.success("GRN Processed Successfully")
         setOpen(false)
         setStep(1)
         setSelectedPO(null)
         setInvoiceNumber("")
       } else {
         toast.error(result.error || "Failed to process GRN")
       }
    } catch (error) {
       console.error("GRN Submit Error:", error)
       toast.error("A network error occurred. Please try again.")
    } finally {
       setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button>Add Stock (GRN)</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Goods Receipt Notice</DialogTitle>
          <DialogDescription>Process incoming materials from purchase orders</DialogDescription>
        </DialogHeader>
        <div className="bg-[#1D3534] p-8 text-white flex items-center justify-between">
           <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#17686F] flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <Package className="h-6 w-6" />
              </div>
              <div>
                 <h2 className="text-xl font-black tracking-tight uppercase">Goods Receipt Notice</h2>
                 <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mt-1">Receipt & Traceability Hub</p>
              </div>
           </div>
           <div className="flex items-center gap-2">
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 1 ? "bg-emerald-500" : "bg-white/10")} />
              <div className={cn("h-2 w-8 rounded-full transition-all", step === 2 ? "bg-emerald-500" : "bg-white/10")} />
           </div>
        </div>

        <div className="p-10 max-h-[70vh] overflow-y-auto">
           {step === 1 ? (
              <div className="space-y-6">
                 <div className="flex items-center justify-between mb-8">
                    <div>
                       <h3 className="text-lg font-black text-[#1D3534]">Select Purchase Order</h3>
                       <p className="text-xs text-slate-400 font-medium">Choose an approved PO to initiate the receipt process.</p>
                    </div>
                    <div className="relative w-64">
                       <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                       <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10 rounded-xl h-10 bg-slate-50 border-slate-100 text-[11px] font-bold" placeholder="Search PO Number..." />
                    </div>
                 </div>

                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pos.map((po) => (
                       <button 
                         key={po.id}
                         onClick={() => handleSelectPO(po)}
                         className="flex flex-col p-6 rounded-3xl border border-slate-100 hover:border-[#17686F]/30 hover:bg-[#17686F]/5 transition-all text-left group"
                       >
                          <div className="flex items-center justify-between mb-4">
                             <span className="text-sm font-black text-[#17686F] tracking-tighter">{po.poNumber}</span>
                             <Badge className="rounded-lg bg-slate-100 text-slate-500 text-[8px] font-black tracking-widest px-2 py-0.5 border-0">{po.type}</Badge>
                          </div>
                          <div className="flex items-center gap-2 text-slate-900 font-black text-sm mb-1">
                             <Truck className="h-4 w-4 text-slate-300" />
                             {po.supplier.name}
                          </div>
                          <div className="mt-4 flex items-center justify-between">
                             <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{po.items.length} Items Pending</span>
                             <ChevronRight className="h-4 w-4 text-slate-200 group-hover:translate-x-1 transition-transform" />
                          </div>
                       </button>
                    ))}
                 </div>
              </div>
           ) : (
              <div className="space-y-8">
                 <div className="grid grid-cols-3 gap-8 p-8 rounded-3xl bg-slate-50 border border-slate-100">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">GRN Reference</Label>
                       <Input 
                         value={grnNumber} 
                         disabled 
                         className="rounded-xl h-12 bg-slate-100 border-slate-200 font-black text-xs text-[#17686F] cursor-not-allowed opacity-100" 
                       />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">PO Reference</Label>
                       <Input 
                         value={selectedPO?.poNumber || ""} 
                         disabled 
                         className="rounded-xl h-12 bg-slate-100 border-slate-200 font-black text-xs text-slate-500 cursor-not-allowed opacity-100" 
                       />
                    </div>
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Invoice Number</Label>
                       <Input 
                         value={invoiceNumber} 
                         onChange={(e) => setInvoiceNumber(e.target.value)}
                         placeholder="Enter Invoice No..." 
                         className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30" 
                       />
                    </div>
                 </div>

                 <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-6">
                       <Boxes className="h-5 w-5 text-[#17686F]" />
                       <h3 className="text-lg font-black text-[#1D3534] tracking-tight">Receipt Verification</h3>
                    </div>

                    <div className="rounded-3xl border border-slate-100 overflow-hidden">
                       <table className="w-full">
                          <thead className="bg-slate-50/50 border-b border-slate-50">
                             <tr className="h-12">
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-left pl-6">Material Description</th>
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Purchased</th>
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center w-32">Received</th>
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center w-40">Batch ID</th>
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Add to Stock</th>
                             </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-50">
                             {items.map((item, idx) => (
                                <tr key={idx} className="h-20 hover:bg-slate-50/30 transition-all">
                                   <td className="pl-6">
                                      <div className="flex flex-col">
                                         <span className="text-xs font-bold text-slate-900 leading-tight">{item.description}</span>
                                         <span className="text-[9px] font-black text-[#17686F] uppercase tracking-widest mt-1">Pending receipt</span>
                                      </div>
                                   </td>
                                   <td className="text-center font-black text-sm text-slate-400">{item.qtyPurchased}</td>
                                   <td className="px-4">
                                      <Input 
                                        type="number"
                                        value={item.qtyReceived}
                                        onChange={(e) => {
                                           const newItems = [...items]
                                           newItems[idx].qtyReceived = e.target.value
                                           setItems(newItems)
                                        }}
                                        className="h-10 rounded-xl bg-white border-slate-200 text-center font-black text-xs"
                                      />
                                   </td>
                                   <td className="px-4">
                                      <Input 
                                        placeholder="Assign Batch..."
                                        value={item.batchId}
                                        onChange={(e) => {
                                           const newItems = [...items]
                                           newItems[idx].batchId = e.target.value.toUpperCase()
                                           setItems(newItems)
                                        }}
                                        className="h-10 rounded-xl bg-white border-slate-200 text-center font-black text-[10px] text-amber-600 uppercase tracking-widest"
                                      />
                                   </td>
                                   <td className="text-center">
                                      <button 
                                        onClick={() => {
                                           const newItems = [...items]
                                           newItems[idx].addToStock = !newItems[idx].addToStock
                                           setItems(newItems)
                                        }}
                                        className={cn(
                                          "h-8 w-8 rounded-xl border-2 transition-all flex items-center justify-center mx-auto",
                                          item.addToStock ? "bg-emerald-500 border-emerald-500 text-white" : "bg-white border-slate-100 text-transparent"
                                        )}
                                      >
                                         <Check className="h-4 w-4" />
                                      </button>
                                   </td>
                                </tr>
                             ))}
                          </tbody>
                       </table>
                    </div>
                 </div>

                 <div className="pt-10 flex items-center gap-4 border-t border-slate-50">
                    <Button 
                      variant="ghost" 
                      onClick={() => setStep(1)}
                      className="rounded-2xl h-14 px-8 text-[10px] font-black uppercase tracking-widest text-slate-400"
                    >
                       Back to selection
                    </Button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={loading}
                      className="flex-1 rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[12px] tracking-[0.2em] shadow-xl shadow-[#17686F]/20 border-0 gap-3"
                    >
                       {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
                       Finalize Goods Receipt
                    </Button>
                 </div>
              </div>
           )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
