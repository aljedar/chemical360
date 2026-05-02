/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { handlePOUpdateAction } from "@/app/actions/procurement"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, CheckCircle, Package, Truck, ArrowRight, Info, Activity } from "lucide-react"
import Link from "next/link"

export default async function PurchaseOrderDetailPage({ params }: { params: { id: string } }) {
  const po = await prisma.purchaseOrder.findUnique({
    where: { id: params.id },
    include: {
      supplier: true,
      jobOrder: {
        include: {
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

  if (!po) {
    notFound()
  }

  let items: any[] = []
  try {
    items = JSON.parse(po.items)
  } catch (e) {
    console.error("Failed to parse PO items", e)
  }

  const isSent = po.status === "SENT"
  const isConfirmed = po.status === "CONFIRMED"
  const isDelivered = po.status === "DELIVERED"
  const isFinalized = isDelivered

  // Safe data extraction
  const supplierName = po.supplier?.name || "UNDEFINED SUPPLIER"
  const clientName = po.jobOrder?.quotation?.enquiry?.client?.name || "UNSPECIFIED ENTITY"
  const joId = po.jobOrder?.id.slice(0, 8).toUpperCase() || "N/A"


  return (
    <div className="space-y-12 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard/procurement" className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               Audit Acquisition
            </h1>
            <div className="flex items-center gap-4">
               <div className="h-[3px] w-12 bg-[#17686F]" />
               <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                  PO-{po.id.slice(0, 8).toUpperCase()} {"//"} Authorization Protocol
               </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Badge className="rounded-xl bg-background border border-slate-200 text-slate-900 font-black uppercase text-[10px] tracking-widest px-6 py-2.5 shadow-sm">
            {po.status}
          </Badge>
          <Link href={`/dashboard/job-orders/${po.jobOrderId}`}>
             <Button className="rounded-xl h-12 px-8 bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-[10px] tracking-widest shadow-lg shadow-[#17686F]/20 flex items-center gap-4 border-0 transition-all duration-200 ease-out hover:scale-[1.05] active:scale-[0.95] hover:shadow-xl hover:shadow-[#17686F]/40">
                Access Job Order {joId} <ArrowRight className="h-4 w-4" />
             </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-12">
          {/* ITEMS SECTION */}
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                 <Package className="h-4 w-4" /> Material Acquisition Log
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/5 h-12">
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 pl-10">Material Class</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right">Qty</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right">Unit Cost</TableHead>
                    <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 text-right pr-10">Net Delta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any, idx: number) => (
                    <TableRow key={idx} className="h-20 border-b border-border/20">
                      <TableCell className="pl-10 text-xs font-bold text-foreground opacity-90">{item.material}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground/60">{item.qty}</TableCell>
                      <TableCell className="text-right text-xs text-muted-foreground/60">AED {item.unitCost?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-right text-base font-black text-slate-900 pr-10">AED {(item.qty * item.unitCost)?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="p-10 bg-slate-50 border-t border-slate-100 flex justify-end">
                 <div className="flex flex-col items-end w-80">
                    <span className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 mb-2">Total Authorization Amount</span>
                    <div className="text-4xl font-black tracking-tighter text-slate-900 border-b-[4px] border-[#17686F] pb-2">AED {po.totalCost?.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                 </div>
              </div>
            </CardContent>
          </Card>

          {isDelivered && (
            <div className="bg-emerald-500/5 rounded-[2.5rem] border border-emerald-500/20 p-10 flex items-start gap-8 shadow-xl shadow-emerald-500/5">
               <div className="h-14 w-14 bg-emerald-500 text-white flex items-center justify-center rounded-2xl shadow-lg shadow-emerald-500/30">
                  <Truck className="h-8 w-8" />
               </div>
               <div className="space-y-4">
                  <h4 className="text-2xl font-black uppercase tracking-tight text-emerald-900 leading-tight">Inventory Sync Complete</h4>
                  <p className="text-[13px] text-emerald-600/60 leading-relaxed font-medium">
                     Materials from this acquisition have been successfully migrated to the Stock Registry. High-integrity record verified by system audit.
                  </p>
                  <Link href="/dashboard/stock" className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.3em] text-[#17686F] hover:text-[#125358] transition-all mt-2">
                     Access Inventory Sentinel <ArrowRight className="h-4 w-4" />
                  </Link>
               </div>
            </div>
          )}
        </div>

        <div className="space-y-12">
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                 <Activity className="h-4 w-4" /> Status Flow
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 space-y-10">
               <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 mb-6 block underline decoration-slate-100 underline-offset-8">Supplier Entity</h4>
                  <div className="space-y-2">
                     <p className="text-2xl font-black uppercase text-slate-900 tracking-tight leading-none">{supplierName}</p>
                     <p className="text-[11px] font-black text-[#17686F] uppercase tracking-widest">{po.supplier?.email || "NO CONTACT INFO"}</p>
                  </div>
               </div>

               <div className="pt-4 border-t border-slate-50">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-400 mb-6 block underline decoration-slate-100 underline-offset-8">Fulfilment Allocation</h4>
                  <div className="space-y-2">
                     <p className="text-2xl font-black uppercase text-slate-900 tracking-tight leading-none">{clientName}</p>
                     <p className="text-[11px] font-black text-[#17686F] tracking-widest uppercase">NODE: JO-{joId}</p>
                  </div>
               </div>

               {!isFinalized && (
                 <div className="space-y-6 pt-4 border-t border-slate-50">
                    <div className="flex items-center gap-3 mb-6">
                       <Activity className="h-4 w-4 text-[#17686F] animate-pulse" />
                       <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Manual Override Flow</span>
                    </div>
                    
                    {isSent && (
                      <form action={handlePOUpdateAction.bind(null, po.id, "CONFIRMED")}>
                        <Button type="submit" className="w-full rounded-xl h-14 bg-white text-slate-900 border border-slate-200 shadow-xl shadow-slate-200/20 hover:shadow-[#17686F]/5 hover:scale-[1.01] active:scale-[0.99] transition-all duration-200 ease-out font-black uppercase text-[10px] tracking-[0.3em] gap-4">
                          <CheckCircle className="h-5 w-5 text-emerald-500" /> Supplier Confirm
                        </Button>
                      </form>
                    )}

                    {(isSent || isConfirmed) && (
                      <form action={handlePOUpdateAction.bind(null, po.id, "DELIVERED")}>
                        <Button type="submit" className="w-full rounded-[1.5rem] h-16 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-black uppercase text-[10px] tracking-[0.4em] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ease-out border-0 gap-4 mt-6">
                          <Truck className="h-5 w-5 text-white" /> Confirm Delivery
                        </Button>
                      </form>
                    )}
                 </div>
               )}
            </CardContent>
          </Card>

          <div className="bg-slate-900 p-8 rounded-[2rem] border border-slate-900 flex items-start gap-6 shadow-xl group">
             <div className="h-10 w-10 bg-white/5 border border-white/10 flex items-center justify-center group-hover:bg-[#17686F] transition-all rounded-lg">
                <Info className="h-5 w-5 text-[#17686F] group-hover:text-white" />
             </div>
             <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 leading-relaxed">
                System Audit: This document is a legally binding procurement authorization within the JSF manufacturing registry.
             </p>
          </div>
        </div>
      </div>
    </div>
  )
}
