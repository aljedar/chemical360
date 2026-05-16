/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { handleInvoiceUpdateAction } from "@/app/actions/invoice"
import { ArrowLeft, CheckCircle, CreditCard, Send, Truck, Receipt, Activity, Info } from "lucide-react"
import Link from "next/link"

export default async function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: params.id },
    include: {
      jobOrder: {
        include: {
          items: {
            include: { itemMaster: true }
          },
          quotation: {
            include: {
              enquiry: {
                include: { client: true }
              }
            }
          }
        }
      }
    }
  })

  if (!invoice) {
    notFound()
  }

  const items = invoice.jobOrder.items.map(i => ({
    name: i.itemMaster.description || i.itemMaster.itemCode,
    spec: i.itemMaster.grade ? `${i.itemMaster.grade} ${i.itemMaster.thickness || ""}` : "",
    qty: i.quantity,
    unitPrice: i.unitPrice
  }))
  
  const subtotal = items.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0)
  
  const isDraft = invoice.status === "DRAFT"
  const isSent = invoice.status === "SENT"
  const isPaid = invoice.status === "PAID"
  const isOverdue = isSent && invoice.dueDate && new Date(invoice.dueDate) < new Date()


  return (
    <div className="space-y-12 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard/invoices" className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               Audit Invoice
            </h1>
            <div className="flex items-center gap-4">
                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                   {invoice.invoiceNumber} {"//"} {invoice.jobOrder.quotation?.enquiry?.client?.name || "DIRECT CLIENT ORDER"}
                </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Badge className="rounded-xl bg-background border border-slate-200 text-slate-900 font-black uppercase text-[10px] tracking-widest px-6 py-2.5 shadow-sm">
            {invoice.status}
          </Badge>
          {isOverdue && (
             <Badge className="rounded-xl bg-rose-600 border-none text-white font-black uppercase text-[10px] tracking-widest px-6 py-2.5 animate-pulse shadow-xl shadow-rose-600/30">
                OVERDUE NODE
             </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-12 md:grid-cols-3">
        {/* Financial Details */}
        <div className="md:col-span-2 space-y-12">
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                <Receipt className="h-4 w-4" /> Financial Particulars · {items.length} Units Detected
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/5 h-12">
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 pl-10">Service / Item Descriptor</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right">Qty</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right">Rate Protocol</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right pr-10">Net Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any, idx: number) => (
                    <TableRow key={idx} className="h-20 border-b border-border/20">
                      <TableCell className="pl-10 text-xs font-bold text-foreground opacity-90">
                         <div className="flex flex-col">
                            <span className="text-[12px] uppercase tracking-tight">{item.name}</span>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 opacity-60 lowercase">{item.spec}</span>
                         </div>
                      </TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground/60">{item.qty}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground/60">AED {item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-right text-[13px] font-black text-slate-900 pr-10">AED {(item.qty * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="p-10 bg-slate-50 border-t border-slate-100 flex justify-end">
                <div className="w-80 space-y-4">
                  <div className="flex justify-between text-[11px] text-slate-400 font-black uppercase tracking-widest">
                    <span>Subtotal</span>
                    <span className="text-slate-600">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-1">VAT (5%)</span>
                    <span className="text-slate-600">AED {invoice.vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="h-16 w-px bg-slate-100 mx-4" />
                  <div className="bg-[#1D3534] rounded-2xl p-6 px-10 text-right shadow-2xl shadow-[#1D3534]/20">
                    <span className="text-[10px] font-black text-[#17686F] uppercase tracking-[0.3em] block mb-2">Invoice Total</span>
                    <span className="text-xl font-black tracking-tighter text-white">AED {(subtotal + invoice.vatAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Management Sidebar */}
        <div className="space-y-12">
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                <Activity className="h-4 w-4" /> Management Protocol
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 space-y-8">
              <div className="space-y-4">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block mb-2 underline decoration-slate-100 underline-offset-8">Payment Schedule</label>
                <div className="flex items-center justify-between p-6 bg-slate-50 border border-slate-100 rounded-2xl">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Issued</span>
                      <span className="text-[11px] font-black text-slate-600 mt-1 uppercase tracking-tighter">{new Date(invoice.issuedAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}</span>
                  </div>
                  <div className="flex flex-col">
                      <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Maturity Date</span>
                      <span className={`text-[11px] font-black mt-1 uppercase tracking-tighter ${isOverdue ? 'text-rose-600 animate-pulse' : 'text-slate-600'}`}>{invoice.dueDate ? new Date(invoice.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase() : "-"}</span>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-100 underline-offset-8">Linked Reference</label>
                <Link href={`/dashboard/job-orders/${invoice.jobOrderId}`} className="block group">
                  <div className="p-6 border border-slate-100 group-hover:border-[#17686F] bg-slate-50 transition-all flex items-center justify-between rounded-2xl">
                     <div className="flex flex-col">
                        <span className="text-xs font-black uppercase text-slate-900 tracking-tight leading-none group-hover:text-[#17686F] transition-colors">JO-{invoice.jobOrder.id.slice(0, 8).toUpperCase()}</span>
                        <span className="text-[9px] uppercase font-black text-slate-400 tracking-widest mt-2 flex items-center gap-2">
                           <div className="h-1.5 w-1.5 bg-[#17686F] rounded-full" /> {invoice.jobOrder.status}
                        </span>
                     </div>
                     <div className="h-10 w-10 bg-white border border-slate-200 flex items-center justify-center shadow-lg shadow-slate-200/20 rounded-xl group-hover:translate-x-1 group-hover:translate-y-1 transition-all">
                        <ArrowLeft className="h-4 w-4 text-slate-300 rotate-180" />
                     </div>
                  </div>
                </Link>
              </div>

              <div className="space-y-4 pt-4">
                 <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block mb-2">Document Controls</label>
                 <Button 
                    variant="outline" 
                    className="w-full rounded-xl h-14 bg-white text-slate-900 border border-slate-200 font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-slate-200/20 hover:shadow-[#17686F]/5 hover:border-[#17686F]/30 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 ease-out flex items-center justify-center gap-4" 
                    asChild
                 >
                    <Link href={`/dashboard/job-orders/delivery-order/${invoice.jobOrderId}`} target="_blank">
                      <Truck className="h-4 w-4 opacity-40" /> Print Delivery Order
                    </Link>
                 </Button>
                 
                  {isDraft && (
                    <form action={handleInvoiceUpdateAction.bind(null, invoice.id, "SENT")} className="w-full">
                      <Button type="submit" className="w-full rounded-[1.5rem] h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ease-out border-0">
                        <Send className="mr-4 h-4 w-4" /> Send to Client
                      </Button>
                    </form>
                  )}

                  {isSent && (
                    <form action={handleInvoiceUpdateAction.bind(null, invoice.id, "PAID")} className="w-full">
                      <Button type="submit" className="w-full rounded-[1.5rem] h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ease-out border-0">
                        <CreditCard className="mr-4 h-4 w-4 text-white" /> Mark as Paid
                      </Button>
                    </form>
                  )}

                  {isPaid && (
                     <div className="p-8 bg-emerald-500/5 rounded-[1.5rem] border border-emerald-500/20 text-emerald-700 font-black text-center text-[10px] uppercase tracking-[0.3em] flex items-center justify-center gap-4 shadow-lg shadow-emerald-500/5">
                        <CheckCircle className="h-5 w-5" /> INVOICE FINALIZED
                     </div>
                  )}
              </div>
            </CardContent>
          </Card>

          <div className="bg-gradient-to-br from-[#17686F] to-[#008F72] p-10 rounded-[2.5rem] flex items-start gap-6 shadow-2xl shadow-[#17686F]/30 group border-0 mt-8">
             <div className="h-12 w-12 bg-white/10 border border-white/20 flex items-center justify-center group-hover:scale-110 transition-all rounded-2xl shadow-inner">
                <Info className="h-6 w-6 text-white" />
             </div>
             <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white leading-relaxed opacity-90">
                System Audit: This document is a legally binding financial authorization within the JSF manufacturing registry.
             </p>
          </div>
        </div>
      </div>
    </div>
  )
}
