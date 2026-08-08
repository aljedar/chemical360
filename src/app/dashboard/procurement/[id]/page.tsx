/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound, redirect } from "next/navigation"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { handlePOUpdateAction } from "@/app/actions/procurement"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, CheckCircle, Package, Truck, ArrowRight, Info, Activity, Calendar, ShieldCheck, FileText, XCircle, Pencil } from "lucide-react"
import Link from "next/link"
import { format } from "date-fns"
import { POApprovalActions } from "@/components/procurement/po-approval-actions"
import { POSendApprovalAction } from "@/components/procurement/po-send-approval-action"
import { PODownloadButton } from "@/components/procurement/po-download-button"
import { POPDFViewButton } from "@/components/procurement/po-pdf-view-button"
import { POSendToSupplierButton } from "@/components/procurement/po-send-supplier-button"
import { ActivityTimeline } from "@/components/ui/ActivityTimeline"
import { CreatePOVendorBillDialog } from "@/components/procurement/create-po-vendor-bill-dialog"

export const dynamic = 'force-dynamic'

export default async function PurchaseOrderDetailPage({ params }: { params: { id: string } }) {
  const session: any = await getServerSession(authOptions)
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard")
  }

  // Using queryRaw to bypass stale Prisma client validation
  const pos = await prisma.$queryRaw`
    SELECT 
      po.*,
      s.name as "supplierName",
      s.country as "supplierCountry",
      s.email as "supplierEmail",
      c.name as "clientName",
      jo."jobOrderNumber" as "jobOrderNumber"
    FROM "PurchaseOrder" po
    LEFT JOIN "Supplier" s ON po."supplierId" = s.id
    LEFT JOIN "JobOrder" jo ON po."jobOrderId" = jo.id
    LEFT JOIN "Quotation" q ON jo."quotationId" = q.id
    LEFT JOIN "Enquiry" e ON q."enquiryId" = e.id
    LEFT JOIN "Client" c ON e."clientId" = c.id
    WHERE po.id = ${params.id}
    LIMIT 1
  ` as any[]

  const po = pos[0]

  if (!po) {
    notFound()
  }

  const items = await prisma.$queryRaw`SELECT * FROM "PurchaseOrderItem" WHERE "poId" = ${po.id}` as any[]
  const receipts = await prisma.$queryRaw`SELECT * FROM "GoodsReceiptNotice" WHERE "poId" = ${po.id}` as any[]
  
  const users = await prisma.user.findMany({
    select: { id: true, name: true },
    orderBy: { name: 'asc' }
  })

  const allAccounts = await prisma.ledgerAccount.findMany({
    select: { id: true, name: true, accountNumber: true, type: true },
    orderBy: { accountNumber: 'asc' }
  })

  const isApproved = po.controlStatus === "APPROVED"
  const isDelivered = po.deliveryStatus === "DELIVERED"
  const isPartial = po.deliveryStatus === "PARTIAL_DELIVERY"
  const isInProgress = po.deliveryStatus === "IN_PROGRESS"

  const supplierName = po.supplierName || "UNDEFINED"
  const clientName = po.clientName || "UNSPECIFIED"
  const displayJoNumber = po.jobOrderNumber || (po.jobOrderId ? `JO-${po.jobOrderId.slice(0, 8).toUpperCase()}` : "N/A")

  return (
    <div className="space-y-12 py-4 px-2">
      {/* HEADER SECTION */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/procurement" className="h-14 w-14 flex items-center justify-center bg-white border border-slate-100 shadow-xl shadow-slate-200/40 rounded-[1.25rem] hover:translate-x-1 transition-all group active:scale-95">
            <ArrowLeft className="h-6 w-6 text-slate-400 group-hover:text-[#17686F]" />
          </Link>
          <div className="space-y-2">
            <div className="flex items-center gap-3">
               <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase leading-none">
                  {po.poNumber}
               </h1>
               <Badge className="bg-slate-900 text-white rounded-lg px-2 py-0.5 font-black text-[10px] tracking-widest border-0">
                 REV {po.revision}
               </Badge>
            </div>
            <div className="flex items-center gap-4">
               <div className="h-px w-8 bg-[#17686F]" />
               <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.4em]">
                  {po.type} Acquisition Protocol
               </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex flex-col items-end gap-2">
             <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Control Status</span>
             <Badge className={`rounded-xl px-6 py-2.5 font-black uppercase text-[10px] tracking-widest border-0 transition-all ${
               po.controlStatus === "APPROVED" ? "bg-emerald-500 text-white" :
               po.controlStatus === "REJECTED" ? "bg-rose-500 text-white" :
               po.controlStatus === "SENT_FOR_APPROVAL" ? "bg-[#17686F] text-white shadow-lg shadow-[#17686F]/20" :
               "bg-slate-100 text-slate-500"
             }`}>
               {po.controlStatus.replace(/_/g, ' ')}
             </Badge>
          </div>
          <div className="flex flex-col items-end gap-2">
             <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Delivery State</span>
             <Badge variant="outline" className={`rounded-xl px-6 py-2.5 font-black uppercase text-[10px] tracking-widest transition-all ${
               po.deliveryStatus === "DELIVERED" ? "border-emerald-200 bg-emerald-50 text-emerald-600" :
               po.deliveryStatus === "PARTIAL_DELIVERY" ? "border-amber-200 bg-amber-50 text-amber-600" :
               po.deliveryStatus === "IN_PROGRESS" ? "border-sky-200 bg-sky-50 text-sky-600" :
               "border-slate-100 bg-slate-50 text-slate-400"
             }`}>
               {po.deliveryStatus.replace(/_/g, ' ')}
             </Badge>
          </div>
          {po.jobOrderId && (
            <div className="flex items-center gap-3">
              <POSendToSupplierButton 
                poId={po.id}
                poNumber={po.poNumber}
                revision={po.revision ?? 0}
                supplierName={supplierName}
                supplierEmail={po.supplierEmail || ""}
                controlStatus={po.controlStatus}
              />
              <POPDFViewButton poId={po.id} />
              <PODownloadButton 
                poId={po.id} 
                variant="outline" 
                size="default" 
                className="rounded-2xl h-14 px-6 border-slate-200 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-[#17686F] hover:border-[#17686F] transition-all" 
              />
              <Link href={`/dashboard/procurement/${po.id}/edit`}>
                 <Button variant="outline" className="rounded-2xl h-14 px-8 border-slate-200 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-[#17686F] hover:border-[#17686F] transition-all flex items-center gap-4">
                    <Pencil className="h-4 w-4" /> Edit Document
                 </Button>
              </Link>
              <Link href={`/dashboard/job-orders/${po.jobOrderId}`}>
                 <Button className="rounded-2xl h-14 px-8 bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-[#17686F]/20 flex items-center gap-4 border-0 hover:scale-[1.02] active:scale-[0.98] transition-all">
                    Operation Link <ArrowRight className="h-4 w-4" />
                 </Button>
              </Link>
            </div>
          )}
          {!po.jobOrderId && (
             <div className="flex items-center gap-3">
                <POSendToSupplierButton 
                  poId={po.id}
                  poNumber={po.poNumber}
                  revision={po.revision ?? 0}
                  supplierName={supplierName}
                  supplierEmail={po.supplierEmail || ""}
                  controlStatus={po.controlStatus}
                />
                <POPDFViewButton poId={po.id} />
                <PODownloadButton 
                  poId={po.id} 
                  variant="outline" 
                  size="default" 
                  className="rounded-2xl h-14 px-6 border-slate-200 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-[#17686F] hover:border-[#17686F] transition-all" 
                />
                <Link href={`/dashboard/procurement/${po.id}/edit`}>
                  <Button variant="outline" className="rounded-2xl h-14 px-8 border-slate-200 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-[#17686F] hover:border-[#17686F] transition-all flex items-center gap-4">
                     <Pencil className="h-4 w-4" /> Edit Document
                  </Button>
                </Link>
             </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-12">
          {/* ITEMS SECTION */}
          <Card className="rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/30 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-8 px-12 flex flex-row items-center justify-between">
              <CardTitle className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 flex items-center gap-4">
                 <Package className="h-5 w-5" /> Resource Allocation Log
              </CardTitle>
              <div className="flex items-center gap-3">
                 <Calendar className="h-4 w-4 text-slate-300" />
                 <span className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{format(po.createdAt, "dd MMMM yyyy")}</span>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-slate-50/30 h-16 border-0">
                    <TableHead className="text-[10px] uppercase font-black tracking-widest text-slate-400 pl-12">Description</TableHead>
                    <TableHead className="text-[10px] uppercase font-black tracking-widest text-slate-400 text-center">Unit</TableHead>
                    <TableHead className="text-[10px] uppercase font-black tracking-widest text-slate-400 text-center">Qty</TableHead>
                    <TableHead className="text-[10px] uppercase font-black tracking-widest text-slate-400 text-right pr-12">Net Value</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, idx) => (
                    <TableRow key={item.id} className="h-20 border-b border-slate-50 group hover:bg-slate-50/30 transition-colors">
                      <TableCell className="pl-12">
                         <div className="flex flex-col">
                            <span className="text-[14px] font-bold text-slate-800 leading-tight">{item.description}</span>
                            {item.remarks && <span className="text-[10px] font-medium text-slate-400 mt-1">{item.remarks}</span>}
                         </div>
                      </TableCell>
                      <TableCell className="text-center text-[11px] font-black text-slate-400 uppercase tracking-widest">{item.unit}</TableCell>
                      <TableCell className="text-center">
                         <div className="flex flex-col items-center">
                            <span className="text-[14px] font-black text-slate-900 leading-tight">{item.qty}</span>
                            <span className="text-[9px] font-bold text-emerald-500 uppercase tracking-tighter mt-1">Rec: {item.receivedQty}</span>
                         </div>
                      </TableCell>
                      <TableCell className="text-right pr-12">
                         <div className="flex flex-col items-end">
                            <span className="text-[15px] font-black text-slate-900 leading-tight tracking-tighter">{(po as any).currency || "AED"} {item.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                            <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest mt-1">@{(po as any).currency || "AED"} {item.unitCost}</span>
                         </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="p-12 bg-slate-50/50 border-t border-slate-50 flex justify-end">
                 <div className="flex flex-col items-end gap-3">
                    <span className="text-[11px] font-black uppercase tracking-[0.5em] text-slate-300">Final Authorization</span>
                    <div className="text-5xl font-black tracking-tighter text-slate-900 flex items-baseline gap-4">
                       <span className="text-xl text-[#17686F] opacity-60">{(po as any).currency || "AED"}</span>
                       {po.totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </div>
                    {(po as any).currency && (po as any).currency !== "AED" && (
                       <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                          Local Equivalent: AED {(po.totalCost * ((po as any).exchangeRate || 1.0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                       </span>
                    )}
                 </div>
              </div>
            </CardContent>
          </Card>

          {/* GOODS RECEIPT SECTION */}
          {receipts.length > 0 && (
             <div className="space-y-6">
                <div className="flex items-center gap-4 px-6">
                   <ShieldCheck className="h-5 w-5 text-[#17686F]" />
                   <h3 className="text-lg font-black uppercase tracking-tight text-slate-900">Goods Receipt Timeline</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {receipts.map((grn) => (
                      <Card key={grn.id} className="rounded-[2.5rem] border-0 shadow-lg shadow-slate-200/50 bg-white overflow-hidden p-8 space-y-6">
                         <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                               <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
                                  <Truck className="h-5 w-5" />
                               </div>
                               <div className="flex flex-col">
                                  <span className="text-[13px] font-black text-slate-900 uppercase tracking-tight">{grn.grnNumber}</span>
                                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{format(grn.receivedAt, "dd MMM yyyy")}</span>
                               </div>
                            </div>
                            <div className="text-right">
                               <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-1">Invoice</span>
                               <span className="text-[11px] font-black text-[#17686F] tracking-tighter uppercase leading-none">{grn.invoiceNumber}</span>
                            </div>
                         </div>
                         <div className="pt-6 border-t border-slate-50 flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic">Received by {grn.receivedBy || "System Admin"}</span>
                             <Link href={`/dashboard/procurement/grn/${grn.id}`} target="_blank">
                                <Button variant="ghost" className="h-8 rounded-lg text-[9px] font-black uppercase tracking-widest text-[#17686F] hover:bg-[#17686F]/5 border-0">
                                   View Report
                                </Button>
                             </Link>
                         </div>
                      </Card>
                   ))}
                </div>
             </div>
          )}
        </div>

        {/* SIDEBAR INFO */}
        <div className="space-y-12">
          <Card className="rounded-[3rem] border border-slate-100 shadow-2xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-8 px-12">
              <CardTitle className="text-[11px] font-black uppercase tracking-[0.4em] text-slate-400 flex items-center gap-4">
                 <Activity className="h-5 w-5" /> Strategic Context
              </CardTitle>
            </CardHeader>
            <CardContent className="p-12 space-y-12">
               <div>
                  <h4 className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-300 mb-6 block border-l-[3px] border-[#17686F] pl-4">Supplier Node</h4>
                  <div className="space-y-3">
                     <p className="text-2xl font-black uppercase text-slate-900 tracking-tight leading-tight">{supplierName}</p>
                     <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-black text-[#17686F] uppercase tracking-widest">{po.supplierEmail || "NO CONTACT INFO"}</span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{po.supplierCountry || "N/A"}</span>
                     </div>
                  </div>
               </div>

               <div className="pt-4 border-t border-slate-50">
                  <h4 className="text-[10px] font-black uppercase tracking-[0.5em] text-slate-300 mb-6 block border-l-[3px] border-[#17686F] pl-4">Operation Target</h4>
                  <div className="space-y-3">
                     <p className="text-2xl font-black uppercase text-slate-900 tracking-tight leading-tight">{clientName}</p>
                     <div className="flex items-center gap-3">
                        <Badge className="bg-[#17686F]/10 text-[#17686F] rounded-lg border-0 font-black text-[9px] tracking-widest uppercase">{displayJoNumber}</Badge>
                        <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{po.type} Allocation</span>
                     </div>
                  </div>
               </div>

               {/* ACQUISITION DETAILS */}
               <div className="pt-4 border-t border-slate-50 space-y-8">
                  <div className="grid grid-cols-2 gap-8">
                     <div>
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-2">Lead Time</span>
                        <span className="text-[11px] font-black text-slate-900 uppercase tracking-tight">{po.leadTime || "N/A"}</span>
                     </div>
                     <div>
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-2">Terms</span>
                        <span className="text-[11px] font-black text-slate-900 uppercase tracking-tight">{po.paymentTerms || "N/A"}</span>
                     </div>
                  </div>
                  {po.generalRemarks && (
                     <div>
                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest block mb-2">Remarks</span>
                        <p className={`text-[11px] font-medium leading-relaxed italic ${po.controlStatus === "REJECTED" || po.generalRemarks.includes("REJECTION") ? "text-rose-500" : "text-emerald-500"}`}>"{po.generalRemarks}"</p>
                     </div>
                  )}
               </div>

               {/* ACTIONS */}
               <div className="pt-12 border-t border-slate-50 space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                     <FileText className="h-5 w-5 text-slate-300" />
                     <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 leading-none">Authorization Flow</span>
                  </div>
                  
                  <POApprovalActions poId={po.id} currentStatus={po.controlStatus} users={users} />

                   {/* STATE 1: UNAPPROVED PO (DRAFT, SENT_FOR_APPROVAL, etc.) -> GREYED OUT / DISABLED BUTTON */}
                   {po.controlStatus !== "APPROVED" && po.controlStatus !== "BILLED" && (
                      <div className="space-y-4">
                         {po.controlStatus === "DRAFT" && (
                            <POSendApprovalAction poId={po.id} users={users} />
                         )}
                         <Button
                            disabled
                            className="w-full rounded-2xl h-16 bg-slate-100 text-slate-400 font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-3 border border-slate-200 cursor-not-allowed opacity-60"
                         >
                            <FileText className="h-5 w-5" /> Log Supplier Tax Invoice / Vendor Bill
                         </Button>
                         <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest text-center italic">
                            Requires Management Approval before logging into Accounts
                         </p>
                      </div>
                   )}

                   {/* STATE 2: APPROVED PO -> ACTIVE & CLICKABLE BUTTON */}
                   {po.controlStatus === "APPROVED" && (
                      <div className="space-y-4">
                         <div className="w-full rounded-[2.25rem] h-16 bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center gap-4">
                            <div className="h-8 w-8 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                               <CheckCircle className="h-5 w-5" />
                            </div>
                            <span className="text-[11px] font-black uppercase tracking-[0.4em] text-emerald-600">Order Approved</span>
                         </div>
                         <CreatePOVendorBillDialog
                            po={{
                               id: po.id,
                               poNumber: po.poNumber,
                               supplierId: po.supplierId,
                               supplierName: supplierName,
                               totalCost: po.totalCost,
                               items: items.map(i => ({
                                  description: i.description,
                                  qty: i.qty,
                                  unitCost: i.unitCost,
                                  totalValue: i.totalValue
                               }))
                            }}
                            accounts={allAccounts}
                         />
                      </div>
                   )}

                   {/* STATE 3: BILLED PO -> UNCLICKABLE & SHOWS ALREADY ENTERED INTO ACCOUNTS */}
                   {po.controlStatus === "BILLED" && (
                      <div className="space-y-4">
                         <Button
                            disabled
                            className="w-full rounded-2xl h-16 bg-violet-100 text-violet-700 font-black uppercase text-[11px] tracking-widest flex items-center justify-center gap-3 border border-violet-200 cursor-not-allowed"
                         >
                            <CheckCircle className="h-5 w-5 text-violet-600" /> Details Already Entered into Accounts
                         </Button>
                         <div className="w-full rounded-[2.25rem] p-6 bg-violet-500/10 border border-violet-500/20 flex flex-col items-center justify-center gap-3">
                            <p className="text-[10px] font-bold text-violet-600 uppercase tracking-widest text-center">
                               VAT Return Input VAT Recorded & Locked
                            </p>
                            <Link href="/dashboard/accounts/vendor-bills" className="mt-1">
                               <Button variant="outline" size="sm" className="rounded-xl border-violet-200 text-violet-700 hover:bg-violet-100 text-[9px] font-black uppercase tracking-widest">
                                  View Accounts Payable <ArrowRight className="h-3 w-3 ml-1" />
                               </Button>
                            </Link>
                         </div>
                      </div>
                   )}
               </div>
            </CardContent>
          </Card>

          <div className="bg-slate-900 p-10 rounded-[3rem] border border-slate-800 flex items-start gap-8 shadow-2xl group relative overflow-hidden">
             <div className="absolute right-0 top-0 opacity-10 pointer-events-none">
                <ShieldCheck className="h-40 w-40 text-white -translate-y-10 translate-x-10" />
             </div>
             <div className="h-14 w-14 bg-white/10 border border-white/10 flex items-center justify-center group-hover:bg-[#17686F] transition-all duration-500 rounded-2xl shrink-0">
                <Info className="h-6 w-6 text-[#17686F] group-hover:text-white" />
             </div>
             <div className="space-y-4 relative z-10">
                <p className="text-[12px] font-black uppercase tracking-[0.3em] text-white leading-none">Integrated Registry Protocol</p>
                <p className="text-[11px] font-medium text-slate-400 leading-relaxed uppercase tracking-widest opacity-60">
                   This digital authorization constitutes a high-integrity procurement record. Any modifications are tracked via the Revision Sentinel.
                </p>
             </div>
          </div>
        </div>
      </div>

      <div className="mt-12">
        <ActivityTimeline entityId={po.id} />
      </div>
    </div>
  )
}
