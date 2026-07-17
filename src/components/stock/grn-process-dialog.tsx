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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  ChevronRight,
  ArrowRight,
  X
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

export function GRNProcessDialog({ customTrigger, employees = [] }: { customTrigger?: React.ReactNode, employees?: { id: string, name: string, employeeCode: string, department: string }[] }) {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [pos, setPos] = React.useState<PurchaseOrder[]>([])
  const [loading, setLoading] = React.useState(false)
  const [selectedPO, setSelectedPO] = React.useState<PurchaseOrder | null>(null)
  const [invoiceNumber, setInvoiceNumber] = React.useState("")
  const [receivedBy, setReceivedBy] = React.useState("")
  const [remarks, setRemarks] = React.useState("")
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
      totalReceivedSoFar: i.receivedQty || 0,
      qtyReceived: Math.max(0, i.qty - (i.receivedQty || 0)),
      batchId: "",
      addToStock: true,
      itemId: i.itemMasterId
    })))
    setStep(2)
  }

  const handleSubmit = async () => {
    if (!invoiceNumber) {
      toast.error("Invoice number is required")
      return
    }
    if (!receivedBy) {
      toast.error("Received By is required")
      return
    }

    setLoading(true)
    try {
       const result = await processGRN({
         grnNumber,
         poId: selectedPO!.id,
         invoiceNumber,
         receivedBy,
         notes: remarks,
         items: items
           .filter(i => Number(i.qtyReceived) > 0)
           .map(i => ({
             poItemId: i.poItemId,
             itemId: i.itemId,
             qtyReceived: Number(i.qtyReceived),
             batchNumber: i.batchId || "DEFAULT",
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

  React.useEffect(() => {
    if (!open) {
      setStep(1)
      setSelectedPO(null)
      setInvoiceNumber("")
    }
  }, [open])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || <Button>Add Stock (GRN)</Button>}
      </DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[90vh] bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 flex flex-col">
        <DialogHeader className="sr-only">
          <DialogTitle>Goods Receipt Notice</DialogTitle>
          <DialogDescription>Process incoming materials from purchase orders</DialogDescription>
        </DialogHeader>
        <div className="bg-[#1D3534] p-8 text-white flex items-center justify-between shrink-0">
           <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl bg-[#17686F] flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                 <Package className="h-6 w-6" />
              </div>
              <div>
                 <h2 className="text-xl font-black tracking-tight uppercase">Goods Receipt Notice</h2>
                 <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mt-1">Receipt & Traceability Hub</p>
              </div>
           </div>
           <div className="flex items-center gap-4 mr-12">
              <div className="flex items-center gap-2">
                 <button 
                   onClick={() => setStep(1)}
                   className={cn("h-2 w-8 rounded-full transition-all hover:bg-emerald-400/50", step === 1 ? "bg-emerald-500" : "bg-white/10")} 
                 />
                 <button 
                   onClick={() => selectedPO && setStep(2)}
                   disabled={!selectedPO}
                   className={cn("h-2 w-8 rounded-full transition-all hover:bg-emerald-400/50 disabled:cursor-not-allowed", step === 2 ? "bg-emerald-500" : "bg-white/10")} 
                 />
              </div>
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

                 <div className="grid grid-cols-1 gap-3">
                    {pos.map((po) => (
                       <button 
                         key={po.id}
                         onClick={() => handleSelectPO(po)}
                         className="flex items-center justify-between p-5 rounded-[2rem] border border-slate-100 bg-white hover:border-[#17686F]/30 hover:bg-[#17686F]/5 transition-all text-left group"
                       >
                          <div className="flex items-center gap-5 min-w-0">
                             <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center text-[#17686F] shrink-0 font-black text-[10px] border border-slate-100 group-hover:bg-white group-hover:border-[#17686F]/20 transition-all">
                                PO
                             </div>
                             <div className="flex flex-col min-w-0">
                                <span className="text-xs font-black text-[#1D3534] tracking-tight">{po.poNumber}</span>
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 truncate">{po.supplier.name}</span>
                             </div>
                          </div>
                          <div className="flex items-center gap-8">
                             <div className="flex flex-col items-end">
                                <span className="text-sm font-black text-[#17686F] tracking-tighter">{po.items.length}</span>
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-tighter">Items Pending</span>
                             </div>
                             <div className="h-8 w-8 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-300 group-hover:bg-[#17686F] group-hover:text-white group-hover:border-[#17686F] group-hover:translate-x-1 transition-all">
                                <ArrowRight className="h-4 w-4" />
                             </div>
                          </div>
                       </button>
                    ))}
                    {pos.length === 0 && (
                      <div className="py-20 text-center bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                        <Package className="h-12 w-12 text-slate-200 mx-auto mb-4" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">No approved purchase orders found</p>
                      </div>
                    )}
                 </div>
              </div>
           ) : (
              <div className="space-y-8">
                 <div className="grid grid-cols-4 gap-8 p-8 rounded-3xl bg-slate-50 border border-slate-100">
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">GRN Reference</Label>
                       <Input 
                         value={grnNumber} 
                         disabled 
                         className="rounded-xl h-12 bg-slate-100 border-slate-200 font-black text-xs text-[#17686F] cursor-not-allowed opacity-100" 
                       />
                    </div>
                    <div className="space-y-2">
                       <div className="flex items-center justify-between px-1">
                         <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">PO Reference</Label>
                         <button onClick={() => setStep(1)} className="text-[9px] font-black text-[#17686F] uppercase hover:underline">Change</button>
                       </div>
                       <Input 
                         value={selectedPO?.poNumber || ""} 
                         disabled 
                         className="rounded-xl h-12 bg-white border-slate-200 font-black text-xs text-slate-500 opacity-100 shadow-sm" 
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
                    <div className="space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Received By</Label>
                       <Select value={receivedBy} onValueChange={setReceivedBy}>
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
                    <div className="col-span-4 space-y-2">
                       <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks</Label>
                       <Input 
                         placeholder="Additional info..." 
                         value={remarks}
                         onChange={(e) => setRemarks(e.target.value)}
                         className="rounded-xl h-12 bg-white border-slate-200 font-bold text-xs" 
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
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Received</th>
                                <th className="text-[9px] font-black uppercase tracking-widest text-slate-400 text-center">Remaining</th>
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
                                         {(item.qtyPurchased - item.totalReceivedSoFar - item.qtyReceived) <= 0 ? (
                                           <span className="text-[9px] font-black text-emerald-500 uppercase tracking-widest mt-1">Fully Received</span>
                                         ) : (
                                           <span className="text-[9px] font-black text-[#17686F] uppercase tracking-widest mt-1">Partial Receipt</span>
                                         )}
                                      </div>
                                   </td>
                                   <td className="text-center font-black text-sm text-slate-300">{item.qtyPurchased}</td>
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
                                   <td className="text-center font-black text-sm text-amber-500/50">
                                      {Math.max(0, item.qtyPurchased - item.totalReceivedSoFar - (Number(item.qtyReceived) || 0))}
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

                 <div className="pt-10 flex items-center justify-between border-t border-slate-50">
                    <button 
                      onClick={() => setStep(1)} 
                      className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] hover:text-[#17686F] transition-all group"
                    >
                       <ChevronRight className="h-4 w-4 rotate-180 text-slate-200 group-hover:text-[#17686F] transition-colors" />
                       Back to selection
                    </button>
                    <Button 
                      onClick={handleSubmit}
                      disabled={loading}
                      className="rounded-2xl h-14 px-10 bg-[#17686F] hover:bg-[#1D3534] text-white font-black uppercase text-[12px] tracking-[0.2em] shadow-xl shadow-[#17686F]/20 border-0 gap-3 transition-all hover:scale-[1.02]"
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
