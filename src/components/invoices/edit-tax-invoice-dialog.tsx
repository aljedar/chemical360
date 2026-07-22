"use client"

import React, { useState } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Copy, FileEdit, CalendarIcon, Plus } from "lucide-react"
import { format } from "date-fns"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { reviseTaxInvoice } from "@/app/actions/invoice"
import { SignatureSelector } from "@/components/signatures/signature-selector"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export function EditTaxInvoiceDialog({ invoice, admins = [], customTrigger }: { invoice: any, admins?: any[], customTrigger?: React.ReactNode }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const [date, setDate] = useState<Date | undefined>(invoice.dueDate ? new Date(invoice.dueDate) : undefined)
  const [remarks, setRemarks] = useState(invoice.remarks || "")
  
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
  const [authorizedByName, setAuthorizedByName] = useState(invoice.authorizedByName || "")
  const [authorizedBySignature, setAuthorizedBySignature] = useState<string | null>(invoice.authorizedBySignature || null)

  React.useEffect(() => {
    if (open) {
      setDate(invoice.dueDate ? new Date(invoice.dueDate) : undefined)
      setRemarks(invoice.remarks || "")
      setAuthorizedByName(invoice.authorizedByName || "")
      setAuthorizedBySignature(invoice.authorizedBySignature || null)

      const freshItems = (invoice.items && invoice.items.length > 0)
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

      setItems(freshItems)
    }
  }, [open, invoice])

  const updateItem = (id: string, field: string, val: any) => {
    setItems(items.map((i: any) => i.id === id ? { ...i, [field]: val } : i))
  }

  async function onSubmit() {
    try {
      setIsSubmitting(true)
      const result: any = await reviseTaxInvoice(invoice.id, {
        dueDate: date,
        remarks,
        authorizedByName,
        authorizedBySignature: authorizedBySignature || undefined,
        items
      })
      toast.success("Tax Invoice updated successfully")
      setOpen(false)
      router.push(`/dashboard/invoices/${result.id}`)
    } catch (e: any) {
      toast.error(e.message || "Failed to update Tax Invoice")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {customTrigger || (
          <Button variant="outline" size="sm" className="gap-2">
            <FileEdit className="h-4 w-4" /> Edit Invoice
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-4xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        {/* HEADER */}
        <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <FileEdit className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight">{invoice.type === "PROFORMA" ? "Edit Proforma Invoice" : "Edit Tax Invoice"}</h2>
              <p className="text-white/60 text-sm font-medium">Update items, metadata and terms</p>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50 mb-1">RECORD</div>
            <div className="text-sm font-bold bg-black/20 px-3 py-1 rounded-lg backdrop-blur-md border border-white/10">
              {invoice.invoiceNumber}
            </div>
          </div>
        </div>

        <div className="p-8 space-y-6 max-h-[75vh] overflow-y-auto">
          <div className="grid grid-cols-2 gap-6">
            <div className="col-span-2 md:col-span-1 space-y-2">
              <Label className="text-xs font-bold uppercase text-slate-500">New Due Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn("w-full justify-start text-left font-normal bg-slate-50", !date && "text-muted-foreground")}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {date ? format(date, "dd/MM/yyyy") : <span>Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0">
                  <Calendar mode="single" selected={date} onSelect={setDate} initialFocus />
                </PopoverContent>
              </Popover>
            </div>

            {/* EDITABLE LINE ITEMS TABLE */}
            <div className="col-span-2 space-y-3">
              <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Line Items (Editable Chart)</Label>
              <div className="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50">
                <Table>
                  <TableHeader className="bg-slate-100">
                    <TableRow>
                      <TableHead className="font-bold text-xs">Item Description</TableHead>
                      <TableHead className="w-[90px] font-bold text-xs">Unit</TableHead>
                      <TableHead className="w-[110px] font-bold text-xs text-right">Qty</TableHead>
                      <TableHead className="w-[140px] font-bold text-xs text-right">Unit Price (AED)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((item: any) => (
                      <TableRow key={item.id}>
                        <TableCell className="p-2">
                          <Input
                            value={item.description}
                            onChange={(e) => updateItem(item.id, "description", e.target.value)}
                            className="bg-white border-slate-200 h-9 font-medium text-xs"
                          />
                        </TableCell>
                        <TableCell className="p-2">
                          <Input
                            value={item.unit}
                            onChange={(e) => updateItem(item.id, "unit", e.target.value)}
                            className="bg-white border-slate-200 h-9 text-xs"
                          />
                        </TableCell>
                        <TableCell className="p-2">
                          <Input
                            type="number"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, "quantity", parseFloat(e.target.value) || 0)}
                            className="bg-white border-slate-200 h-9 text-right text-xs font-bold"
                          />
                        </TableCell>
                        <TableCell className="p-2">
                          <Input
                            type="number"
                            value={item.unitPrice}
                            onChange={(e) => updateItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                            className="bg-white border-slate-200 h-9 text-right text-xs font-bold"
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            <div className="col-span-2 space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">Remarks</Label>
              <Textarea 
                className="bg-slate-50 font-bold text-sm border-slate-100 rounded-xl p-4" 
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Enter remarks to fill the box on PDF..."
              />
            </div>

            <div className="col-span-2">
              <SignatureSelector 
                value={authorizedByName} 
                onChange={setAuthorizedByName} 
                onSignatureChange={setAuthorizedBySignature}
                className="bg-white border-slate-100 h-12 text-xs font-bold text-[#1D3534]"
                label="Authorized Person"
                previewLabel="Signature Upload"
              />
            </div>
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={isSubmitting} className="h-12 flex-1 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-400">Cancel</Button>
          <Button 
            className="h-12 flex-1 rounded-xl bg-[#1D3534] text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#1D3534]/20 border-0" 
            onClick={onSubmit} 
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : (
              <><FileEdit className="h-4 w-4 mr-2" /> Save Invoice</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
