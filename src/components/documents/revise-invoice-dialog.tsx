"use client"
import * as React from "react"
import { useState } from "react"
import { reviseInvoice } from "@/app/actions/invoice"
import { Button } from "@/components/ui/button"
import { RotateCcw, Save } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function ReviseInvoiceDialog({ invoice }: { invoice: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)
  
  const initialItems = (invoice.items && invoice.items.length > 0)
    ? invoice.items.map((i: any) => ({
        id: i.id || Math.random().toString(),
        jobOrderItemId: i.jobOrderItemId || null,
        description: i.description || "",
        unit: i.unit || "PCS",
        unitPrice: Number(i.unitPrice) || 0,
        quantity: Number(i.quantity) || 0,
      }))
    : (invoice.deliveryOrder?.items && invoice.deliveryOrder.items.length > 0)
      ? invoice.deliveryOrder.items.map((i: any) => ({
          id: i.id || Math.random().toString(),
          jobOrderItemId: i.jobOrderItemId || i.jobOrderItem?.id || null,
          description: i.jobOrderItem?.itemMaster?.description || i.jobOrderItem?.description || "Item",
          unit: i.jobOrderItem?.itemMaster?.unit || "PCS",
          unitPrice: Number(i.jobOrderItem?.unitPrice) || 0,
          quantity: Number(i.qtyDelivered) || 0,
        }))
      : (invoice.jobOrder?.items && invoice.jobOrder.items.length > 0)
        ? invoice.jobOrder.items.map((i: any) => ({
            id: i.id || Math.random().toString(),
            jobOrderItemId: i.id || null,
            description: i.itemMaster?.description || i.description || "Item",
            unit: i.itemMaster?.unit || "PCS",
            unitPrice: Number(i.unitPrice) || 0,
            quantity: Number(i.quantity) || 0,
          }))
        : (invoice.quotation?.quotationItems && invoice.quotation.quotationItems.length > 0)
          ? invoice.quotation.quotationItems.map((i: any) => ({
              id: i.id || Math.random().toString(),
              jobOrderItemId: null,
              description: i.name + (i.spec ? ` (${i.spec})` : ""),
              unit: i.unit || "PCS",
              unitPrice: Number(i.unitPrice) || 0,
              quantity: Number(i.qty) || 0,
            }))
          : [{
              id: "new-1",
              jobOrderItemId: null,
              description: "Item Description",
              unit: "PCS",
              unitPrice: 0,
              quantity: 1,
            }]

  const [items, setItems] = useState(initialItems)

  async function handleRevise() {
    setIsPending(true)
    try {
      const payload = items.map((i: any) => ({
        ...i,
        total: Number(i.quantity || 0) * Number(i.unitPrice || 0)
      }))
      const res: any = await reviseInvoice(invoice.id, payload)
      if (res.success) {
        toast.success("Invoice revised successfully")
        setOpen(false)
        router.push("/dashboard/invoices/" + res.newInvoiceId)
      } else {
        toast.error(res.error || "Failed to revise invoice")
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

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
          <RotateCcw className="h-4 w-4" /> Revise
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl rounded-[2.5rem] p-10 border-0 shadow-2xl bg-white">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Revise Invoice</DialogTitle>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            {invoice.invoiceNumber}
          </p>
        </DialogHeader>

        <div className="space-y-6 max-h-[60vh] overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Description</TableHead>
                <TableHead className="w-[100px]">Unit</TableHead>
                <TableHead className="w-[120px] text-right">Qty</TableHead>
                <TableHead className="w-[150px] text-right">Unit Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <Input
                      value={item.description}
                      onChange={(e) => updateItem(item.id, "description", e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      value={item.unit}
                      onChange={(e) => updateItem(item.id, "unit", e.target.value)}
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateItem(item.id, "quantity", parseFloat(e.target.value) || 0)}
                      className="text-right"
                    />
                  </TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                      className="text-right"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="pt-6 flex justify-end gap-4 border-t border-slate-100">
          <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleRevise} disabled={isPending} className="bg-[#17686F] text-white">
            <Save className="h-4 w-4 mr-2" /> {isPending ? "Revising..." : "Save Revision"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
