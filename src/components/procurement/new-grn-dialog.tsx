"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ClipboardCheck, Search, Check, Loader2, ArrowRight, Package } from "lucide-react"
import { getActivePurchaseOrders, createManualGRN } from "@/app/actions/grn"
import { getEmployees } from "@/app/actions/hr"
import { toast } from "sonner"
import { exportGRNPDF } from "@/lib/utils/pdf-export"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"

export function NewGRNDialog() {
  const [open, setOpen] = React.useState(false)
  const [step, setStep] = React.useState(1)
  const [pos, setPos] = React.useState<any[]>([])
  const [selectedPO, setSelectedPO] = React.useState<any>(null)
  const [loading, setLoading] = React.useState(false)
  const [submitting, setSubmitting] = React.useState(false)
  
  const [invoiceNumber, setInvoiceNumber] = React.useState("")
  const [receivedBy, setReceivedBy] = React.useState("")
  const [notes, setNotes] = React.useState("")
  const [items, setItems] = React.useState<any[]>([])
  const [employees, setEmployees] = React.useState<any[]>([])

  const [searchQuery, setSearchQuery] = React.useState("")

  const fetchPOs = async () => {
    setLoading(true)
    try {
      const data = await getActivePurchaseOrders()
      setPos(data)
      const empData = await getEmployees()
      if (empData.success && empData.data) {
        setEmployees(empData.data)
      } else {
        setEmployees([])
      }
    } catch (err) {
      toast.error("Failed to fetch data")
    } finally {
      setLoading(false)
    }
  }

  React.useEffect(() => {
    if (open) {
      fetchPOs()
      setStep(1)
      setSelectedPO(null)
      setInvoiceNumber("")
      setReceivedBy("")
      setNotes("")
      setSearchQuery("")
    }
  }, [open])

  const filteredPOs = React.useMemo(() => {
    return pos.filter(po => 
      po.poNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (po.supplier?.name || "").toLowerCase().includes(searchQuery.toLowerCase())
    )
  }, [pos, searchQuery])

  const handleSelectPO = (po: any) => {
    setSelectedPO(po)
    setItems(po.items.map((it: any) => ({
      ...it,
      alreadyReceived: it.receivedQty,
      balance: it.qty - it.receivedQty,
      newlyReceived: it.qty - it.receivedQty // Default to remaining qty
    })))
    setStep(2)
  }

  const handleSubmit = async () => {
    if (!invoiceNumber) return toast.error("Invoice number is required")
    
    setSubmitting(true)
    try {
      const result = await createManualGRN({
        poId: selectedPO.id,
        invoiceNumber,
        receivedBy,
        notes,
        items: items.map(it => ({
          poItemId: it.id,
          qtyReceived: Number(it.newlyReceived)
        }))
      })

      if (result.success) {
        toast.success(`GRN ${result.grnNumber} generated successfully`)
        
        const grnData = {
          grnNumber: result.grnNumber,
          invoiceNumber,
          receivedAt: new Date(),
          receivedBy,
          purchaseOrder: selectedPO,
          items: items.map(it => ({
            poItem: it,
            qtyReceived: Number(it.newlyReceived)
          }))
        }
        // exportGRNPDF(grnData) // Removed auto-download
        setOpen(false)
      }
    } catch (err) {
      toast.error("Failed to generate GRN")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="rounded-2xl h-12 bg-white border border-slate-100 shadow-sm text-[#17686F] font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all hover:bg-slate-50 active:scale-95 group">
          <ClipboardCheck className="h-5 w-5 text-[#17686F]" /> GRN (Goods Receive Notice)
        </div>
      </DialogTrigger>
      <DialogContent className="max-w-3xl bg-white rounded-[2.5rem] border-0 shadow-2xl p-0 overflow-hidden">
        <DialogHeader className="bg-[#17686F] p-8 text-white relative">
          <div className="absolute top-0 right-0 p-8 opacity-10">
             <ClipboardCheck className="h-24 w-24" />
          </div>
          <DialogTitle className="text-2xl font-black tracking-tight uppercase">
            {step === 1 ? "Select Purchase Order" : "Generate Goods Receipt Notice"}
          </DialogTitle>
          <p className="text-[#17686F]/30 font-bold text-[10px] tracking-[0.3em] uppercase mt-1">
            {step === 1 ? "Strategic Acquisition Protocol // Registry Selection" : `RCC/GRN/XX // PO: ${selectedPO?.poNumber}`}
          </p>
        </DialogHeader>

        <div className="p-8">
          {step === 1 ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                <Input 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Active Purchase Orders..." 
                  className="pl-12 h-14 rounded-2xl bg-slate-50 border-0 font-bold text-sm"
                />
              </div>

              <div className="max-h-[400px] overflow-y-auto space-y-2 pr-2 scrollbar-hide">
                {loading ? (
                  <div className="flex items-center justify-center py-10">
                    <Loader2 className="h-8 w-8 animate-spin text-[#17686F]/20" />
                  </div>
                ) : filteredPOs.length === 0 ? (
                  <div className="text-center py-10 text-slate-400 font-bold text-sm">No matching Purchase Orders found.</div>
                ) : (
                  filteredPOs.map((po) => (
                    <div 
                      key={po.id}
                      onClick={() => handleSelectPO(po)}
                      className="group bg-white border border-slate-100 p-5 rounded-2xl hover:border-[#17686F]/30 hover:shadow-lg transition-all cursor-pointer flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-[#17686F]/5 flex items-center justify-center text-[#17686F]">
                           <Package className="h-6 w-6" />
                        </div>
                        <div>
                          <p className="text-sm font-black text-[#1D3534] uppercase tracking-tight">{po.poNumber}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">{po.supplier?.name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-[10px] font-black text-[#17686F] uppercase tracking-widest">
                             {po.items.length} LINE ITEMS
                          </p>
                          <Badge variant="outline" className="mt-1 rounded-lg border-emerald-100 bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase">
                            {po.deliveryStatus}
                          </Badge>
                        </div>
                        <ArrowRight className="h-5 w-5 text-slate-200 group-hover:text-[#17686F] transition-colors" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Invoice Number</Label>
                  <Input 
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                    placeholder="INV-XXXXX" 
                    className="h-12 rounded-xl bg-slate-50 border-0 font-bold"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Received By</Label>
                  <Select value={receivedBy} onValueChange={setReceivedBy}>
                    <SelectTrigger className="h-12 rounded-xl bg-slate-50 border-0 font-bold">
                      <SelectValue placeholder="Select Employee" />
                    </SelectTrigger>
                    <SelectContent>
                      {employees.map(emp => (
                        <SelectItem key={emp.id} value={emp.name}>{emp.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/30">
                <div className="bg-slate-50 px-6 py-3 grid grid-cols-12 gap-4 items-center">
                  <span className="col-span-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Material Registry</span>
                  <span className="col-span-2 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Purchased</span>
                  <span className="col-span-2 text-[10px] font-black uppercase tracking-widest text-slate-400 text-center">Received</span>
                  <span className="col-span-3 text-[10px] font-black uppercase tracking-widest text-[#17686F] text-right pr-4">Receive Now</span>
                </div>
                <div className="max-h-[300px] overflow-y-auto divide-y divide-slate-100 scrollbar-hide">
                  {items.map((it, idx) => (
                    <div key={it.id} className="p-4 px-6 grid grid-cols-12 gap-4 items-center">
                      <div className="col-span-5">
                        <p className="text-xs font-bold text-[#1D3534] uppercase line-clamp-1">{it.description}</p>
                        <p className={cn(
                          "text-[9px] font-black uppercase mt-0.5 tracking-tighter transition-colors",
                          (it.qty - it.alreadyReceived - Number(it.newlyReceived)) < 0 ? "text-rose-500" : "text-slate-400"
                        )}>
                          Pending: {Math.max(0, it.qty - it.alreadyReceived - Number(it.newlyReceived))} {it.unit}
                        </p>
                      </div>
                      <div className="col-span-2 text-center text-xs font-black text-slate-900">{it.qty}</div>
                      <div className="col-span-2 text-center text-xs font-black text-emerald-600">{it.alreadyReceived}</div>
                      <div className="col-span-3 flex items-center justify-end gap-2">
                        <Input 
                          type="number"
                          value={it.newlyReceived}
                          onChange={(e) => {
                            const newItems = [...items]
                            newItems[idx].newlyReceived = e.target.value
                            setItems(newItems)
                          }}
                          className="w-20 h-10 rounded-lg border-slate-200 font-bold text-center"
                        />
                        <span className="text-[10px] font-black text-slate-400 w-8">{it.unit}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks / Notes</Label>
                <Textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Enter any remarks..." 
                  className="rounded-xl bg-slate-50 border-0 font-bold resize-none h-20"
                />
              </div>

              {selectedPO?.receipts?.length > 0 && (
                <div className="space-y-3">
                   <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Receipt History (Previous GRNs)</Label>
                   <div className="grid grid-cols-1 gap-2 max-h-[150px] overflow-y-auto scrollbar-hide">
                      {selectedPO.receipts.map((rcpt: any) => (
                        <div 
                          key={rcpt.id} 
                          onClick={() => {
                            const grnData = {
                              grnNumber: rcpt.grnNumber,
                              invoiceNumber: rcpt.invoiceNumber,
                              receivedAt: new Date(rcpt.receivedAt),
                              receivedBy: rcpt.receivedBy || "System Admin",
                              purchaseOrder: selectedPO,
                              items: rcpt.items.map((gi: any) => ({
                                poItem: selectedPO.items.find((pi: any) => pi.id === gi.poItemId),
                                qtyReceived: gi.qtyReceived
                              }))
                            }
                            exportGRNPDF(grnData)
                          }}
                          className="bg-slate-50 border border-slate-100 rounded-xl p-3 flex items-center justify-between text-[10px] font-bold cursor-pointer hover:bg-slate-100 hover:border-[#17686F]/20 transition-all group/rcpt"
                        >
                           <div className="flex items-center gap-3">
                              <div className="h-6 w-6 rounded-lg bg-white flex items-center justify-center border border-slate-100 group-hover/rcpt:bg-[#17686F] group-hover/rcpt:text-white transition-colors">
                                 <ClipboardCheck className="h-3 w-3" />
                              </div>
                              <span className="text-[#17686F]">{rcpt.grnNumber}</span>
                              <span className="text-slate-300">|</span>
                              <span className="text-slate-500">INV: {rcpt.invoiceNumber}</span>
                           </div>
                           <div className="flex items-center gap-3">
                              <span className="text-slate-400">{new Date(rcpt.receivedAt).toLocaleDateString()}</span>
                              <Badge variant="outline" className="text-[9px] font-black bg-white border-slate-200">
                                {rcpt.items.reduce((acc: number, item: any) => acc + item.qtyReceived, 0)} ITEMS
                              </Badge>
                           </div>
                        </div>
                      ))}
                   </div>
                </div>
              )}

              <div className="flex gap-4 pt-4">
                <Button 
                  variant="ghost" 
                  onClick={() => setStep(1)}
                  className="flex-1 h-14 rounded-2xl text-[11px] font-black uppercase tracking-widest text-slate-400"
                >
                  Back
                </Button>
                <Button 
                  disabled={submitting || !invoiceNumber}
                  onClick={handleSubmit}
                  className="flex-[2] h-14 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[11px] tracking-widest shadow-xl shadow-[#17686F]/20 border-0 gap-3"
                >
                  {submitting ? <Loader2 className="h-5 w-5 animate-spin" /> : <><Check className="h-5 w-5" /> Generate RCC/GRN Protocol</>}
                </Button>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
