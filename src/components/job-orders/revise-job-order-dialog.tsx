"use client"
import * as React from "react"
import { useState } from "react"
import { reviseJobOrder } from "@/app/actions/job-order"
import { Button } from "@/components/ui/button"
import { RotateCcw, Save, Trash2, Plus } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ScrollArea } from "@/components/ui/scroll-area"

export function ReviseJobOrderDialog({ jobOrder }: { jobOrder: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)
  
  const [items, setItems] = useState(jobOrder.items.map((i: any) => ({
    id: i.id || crypto.randomUUID(),
    itemMasterId: i.itemMasterId,
    itemCode: i.itemMaster?.itemCode || "",
    description: i.itemMaster?.description || "",
    unit: i.itemMaster?.unit || "PCS",
    unitPrice: i.unitPrice,
    quantity: i.quantity,
  })))

  const [clientPurchaseOrder, setClientPurchaseOrder] = useState(jobOrder.clientPurchaseOrder || "")
  const [startDate, setStartDate] = useState(jobOrder.startDate ? new Date(jobOrder.startDate).toISOString().split('T')[0] : "")
  const [dueDate, setDueDate] = useState(jobOrder.dueDate ? new Date(jobOrder.dueDate).toISOString().split('T')[0] : "")

  async function handleRevise() {
    setIsPending(true)
    try {
      const res: any = await reviseJobOrder(jobOrder.id, {
        clientPurchaseOrder,
        startDate: startDate ? new Date(startDate) : undefined,
        dueDate: dueDate ? new Date(dueDate) : undefined,
        items
      })
      if (res.success) {
        toast.success("Job Order revised successfully")
        setOpen(false)
        router.refresh()
      } else {
        toast.error(res.error || "Failed to revise Job Order")
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsPending(false)
    }
  }

  const updateItem = (id: string, field: string, val: any) => {
    setItems(items.map((i: any) => i.id === id ? { ...i, [field]: val } : i))
  }

  const removeItem = (id: string) => {
    setItems(items.filter((i: any) => i.id !== id))
  }

  const addItem = () => {
    setItems([...items, {
      id: crypto.randomUUID(),
      itemMasterId: "",
      itemCode: "",
      description: "",
      unit: "PCS",
      unitPrice: 0,
      quantity: 1,
    }])
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
          <RotateCcw className="h-4 w-4" /> Revise
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl rounded-[2.5rem] p-10 border-0 shadow-2xl bg-white max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="mb-6 shrink-0">
          <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Revise Job Order</DialogTitle>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            {jobOrder.jobOrderNumber}
          </p>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-10 px-10">
          <div className="space-y-8 pb-8">
            <div className="grid grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Client PO / Ref</label>
                <Input 
                  value={clientPurchaseOrder} 
                  onChange={e => setClientPurchaseOrder(e.target.value)} 
                  className="h-11 rounded-xl bg-slate-50/50 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Start Date</label>
                <Input 
                  type="date"
                  value={startDate} 
                  onChange={e => setStartDate(e.target.value)} 
                  className="h-11 rounded-xl bg-slate-50/50 border-slate-200"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Due Date</label>
                <Input 
                  type="date"
                  value={dueDate} 
                  onChange={e => setDueDate(e.target.value)} 
                  className="h-11 rounded-xl bg-slate-50/50 border-slate-200"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1D3534]">Job Order Items</h3>
                <Button onClick={addItem} variant="outline" size="sm" className="h-8 rounded-lg gap-1 border-slate-200">
                  <Plus className="h-3 w-3" /> Add Row
                </Button>
              </div>
              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50/50">
                <Table>
                  <TableHeader className="bg-white">
                    <TableRow>
                      <TableHead className="w-[120px]">Item Code</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="w-[100px]">Unit</TableHead>
                      <TableHead className="w-[120px] text-right">Qty</TableHead>
                      <TableHead className="w-[150px] text-right">Unit Price</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Input
                            value={item.itemCode}
                            onChange={(e) => updateItem(item.id, "itemCode", e.target.value)}
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.description}
                            onChange={(e) => updateItem(item.id, "description", e.target.value)}
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            value={item.unit}
                            onChange={(e) => updateItem(item.id, "unit", e.target.value)}
                            className="h-9"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, "quantity", parseFloat(e.target.value) || 0)}
                            className="h-9 text-right"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={item.unitPrice}
                            onChange={(e) => updateItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                            className="h-9 text-right"
                          />
                        </TableCell>
                        <TableCell>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => removeItem(item.id)}
                            className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </div>
        </ScrollArea>

        <div className="flex justify-end pt-6 shrink-0 mt-4 border-t border-slate-100 gap-3">
          <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl h-11 px-6 text-slate-500 font-bold tracking-wide">
            Cancel
          </Button>
          <Button 
            onClick={handleRevise} 
            disabled={isPending}
            className="rounded-xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-[11px] tracking-widest h-11 px-8 gap-2 shadow-xl shadow-[#17686F]/20"
          >
            <Save className="h-4 w-4" />
            {isPending ? "Revising..." : "Save Revision"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
