"use client"
import * as React from "react"
import { useState } from "react"
import { reviseDeliveryOrder } from "@/app/actions/delivery-order"
import { Button } from "@/components/ui/button"
import { RotateCcw, Save } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function ReviseDeliveryOrderDialog({ deliveryOrder }: { deliveryOrder: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(deliveryOrder.items.map((i: any) => ({
    id: i.id,
    jobOrderItemId: i.jobOrderItemId,
    qtyDelivered: i.qtyDelivered,
    name: i.jobOrderItem.itemMaster.itemName
  })))

  async function handleRevise() {
    setIsPending(true)
    try {
      const res: any = await reviseDeliveryOrder(deliveryOrder.id, items)
      if (res.success) {
        toast.success("Delivery Order revised successfully")
        setOpen(false)
        router.push("/dashboard/delivery-orders/" + res.newDeliveryOrderId)
      } else {
        toast.error(res.error || "Failed to revise DO")
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsPending(false)
    }
  }

  const updateItem = (id: string, qty: number) => {
    setItems(items.map((i: any) => i.id === id ? { ...i, qtyDelivered: qty } : i))
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
          <RotateCcw className="h-4 w-4" /> Revise DO
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl rounded-[2.5rem] p-10 border-0 shadow-2xl bg-white">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Revise Delivery Order</DialogTitle>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            Modify Quantities for {deliveryOrder.doNumber}
          </p>
        </DialogHeader>

        <div className="space-y-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead className="w-[150px] text-right">Qty Delivered</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item: any) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium">{item.name}</TableCell>
                  <TableCell>
                    <Input
                      type="number"
                      value={item.qtyDelivered}
                      onChange={(e) => updateItem(item.id, parseFloat(e.target.value) || 0)}
                      className="text-right"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="pt-4 flex justify-end gap-4">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleRevise} disabled={isPending} className="bg-[#17686F] text-white">
              <Save className="h-4 w-4 mr-2" /> {isPending ? "Revising..." : "Save Revision"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
