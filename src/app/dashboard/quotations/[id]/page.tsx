/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, FileText, Calendar, Landmark, Activity, User, Globe } from "lucide-react"
import Link from "next/link"
import { PDFDownloadButton } from "@/components/quotations/pdf-download-button"
import { PDFViewButton } from "@/components/quotations/pdf-view-button"
import { StatusChangeBadge } from "@/components/quotations/status-change-button"
import { QuotationWorkflowActions } from "@/components/quotations/quotation-workflow-actions"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { ProformaInvoiceDialog } from "@/components/quotations/proforma-invoice-dialog"
import { ActivityTimeline } from "@/components/ui/ActivityTimeline"

export default async function QuotationDetailPage({ params }: { params: { id: string } }) {
  const quotation = await prisma.quotation.findUnique({
    where: { id: params.id },
    include: {
      enquiry: { include: { client: { select: { id: true, name: true, clientCode: true, country: true, website: true, email: true, trn: true } } } },
      quotationItems: true,
      jobOrders: true,
    }
  })

  if (!quotation) notFound()

  const items = quotation.quotationItems
  const subtotal = items.reduce((acc: number, item: any) => acc + (item.qty * item.unitPrice), 0)
  const vat = subtotal * 0.05
  const total = subtotal + vat

  const status = quotation.status

  const session = await getServerSession(authOptions)
  const isAdmin = (session?.user as any)?.role === "ADMIN"
  const isEditor = (session?.user as any)?.role === "ADMIN" || (session?.user as any)?.role === "MANAGER" || (session?.user as any)?.role === "ESTIMATOR"

  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, name: true, email: true }
  })
  
  const employees = await prisma.employee.findMany({ select: { id: true, name: true, employeeCode: true, department: true } })

  return (
    <div className="space-y-10 py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/quotations" className="h-12 w-12 flex items-center justify-center bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-[#17686F] transition-colors" />
          </Link>
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tighter text-[#1D3534]">
               Quotation Audit
            </h1>
             <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em] flex items-center gap-1">
                Protocol: 
                <Link href={`/dashboard/enquiries/${quotation.enquiry.id}`} className="text-slate-600 ml-1 hover:text-[#17686F] underline decoration-slate-300 hover:decoration-[#17686F] transition-all">
                  {quotation.enquiry.description === "Auto-generated for Direct Quotation" ? "DIRECT QUOTE" : quotation.enquiry.enquiryNumber}
                </Link> 
                <span className="ml-1">{"//"} REV{Math.max(0, quotation.version - 1)}</span>
             </p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <ProformaInvoiceDialog quotation={quotation} admins={admins} />
          <StatusChangeBadge currentStatus={quotation.status} />
          {/* <PDFViewButton quotation={quotation} /> */}
          <PDFDownloadButton quotation={quotation} client={quotation.enquiry.client} items={items} />
        </div>
      </div>

      {/* Main Content */}
      <div className="grid gap-8 md:grid-cols-3">
        {/* Line Items */}
        <div className="md:col-span-2 space-y-8">
          <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-8 px-10">
              <CardTitle className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                <FileText className="h-4 w-4 text-[#17686F]" /> Inventory Manifest · {items.length} Units
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50/20 border-b border-slate-50">
                  <TableRow className="hover:bg-transparent border-0 h-16">
                    <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16 pl-10">Registry Code</TableHead>
                    <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16">Description</TableHead>
                    <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16 text-right">Qty</TableHead>
                    <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16 text-right">Unit Price</TableHead>
                    <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16 text-right pr-10">Total Delta</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item: any) => (
                    <TableRow key={item.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                      <TableCell className="text-[11px] font-bold text-slate-400 pl-10 py-4">{item.itemCode}</TableCell>
                      <TableCell className="py-4">
                        <p className="text-[13px] font-bold text-[#1D3534] tracking-tight">{item.name}</p>
                        {item.spec && <p className="text-[10px] font-medium text-slate-400 uppercase tracking-widest mt-1">{item.spec}</p>}
                      </TableCell>
                      <TableCell className="text-right text-[12px] font-bold text-slate-500">{item.qty}</TableCell>
                      <TableCell className="text-right text-[12px] font-bold text-slate-500">AED {item.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                      <TableCell className="text-right text-[13px] font-black text-[#1D3534] pr-10">AED {(item.qty * item.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Totals */}
              <div className="p-10 bg-slate-50/30 flex justify-end">
                <div className="w-80 space-y-4">
                  <div className="flex justify-between text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    <span>Subtotal Protocol</span>
                    <span className="text-slate-600 font-bold">AED {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400 font-black uppercase tracking-widest">
                    <span>VAT (5% Standard)</span>
                    <span className="text-slate-600 font-bold">AED {vat.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                  <div className="h-px bg-slate-200 my-4" />
                  <div className="flex justify-between items-center bg-[#1D3534] rounded-2xl text-white p-6 shadow-xl shadow-[#1D3534]/20">
                    <span className="text-[11px] uppercase tracking-[0.3em] font-black text-[#17686F]">Total Value</span>
                    <span className="text-2xl font-black tracking-tighter text-white">AED {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Remarks Box */}
          {(quotation.remarks || quotation.paymentTerms || quotation.deliveryTerms || quotation.leadTime || quotation.validity) && (
            <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
              <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-6 px-10">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                  <FileText className="h-4 w-4 text-[#17686F]" /> Terms & Remarks
                </CardTitle>
              </CardHeader>
              <CardContent className="p-10 space-y-6">
                {quotation.remarks && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Remarks</h4>
                    <p className="text-[12px] font-medium text-[#1D3534] whitespace-pre-wrap leading-relaxed">{quotation.remarks}</p>
                  </div>
                )}
                {quotation.paymentTerms && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Payment Terms</h4>
                    <p className="text-[12px] font-medium text-[#1D3534] whitespace-pre-wrap leading-relaxed">{quotation.paymentTerms}</p>
                  </div>
                )}
                {quotation.deliveryTerms && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Delivery Terms</h4>
                    <p className="text-[12px] font-medium text-[#1D3534] whitespace-pre-wrap leading-relaxed">{quotation.deliveryTerms}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-6">
                  {quotation.leadTime && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Lead Time</h4>
                      <p className="text-[12px] font-medium text-[#1D3534]">{quotation.leadTime}</p>
                    </div>
                  )}
                  {quotation.validity && (
                    <div className="space-y-2">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Validity</h4>
                      <p className="text-[12px] font-medium text-[#1D3534]">{quotation.validity}</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-8">
          {/* Client Metadata */}
          <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                <User className="h-4 w-4 text-[#17686F]" /> Partner Uplink
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 space-y-8">
              <div className="space-y-3">
                <label className="text-[9px] font-black uppercase tracking-[0.2rem] text-slate-300 underline decoration-slate-100 underline-offset-4">Corporate Node</label>
                <div className="flex items-center gap-4 p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                    <div className="h-10 w-10 bg-[#1D3534] text-[#17686F] rounded-xl flex items-center justify-center font-black text-xs">CL</div>
                    <div>
                      <p className="text-[13px] font-black text-[#1D3534] uppercase tracking-tight">{quotation.enquiry.client.name}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{quotation.enquiry.client.clientCode || "NO-CODE"}</p>
                    </div>
                </div>
              </div>
              
              <div className="space-y-6 pt-4 border-t border-slate-50">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <Landmark className="h-4 w-4 text-slate-300" />
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">TRN Registry</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#1D3534]">{quotation.enquiry.client.trn || "N/A"}</span>
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <Calendar className="h-4 w-4 text-slate-300" />
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Created Date</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#1D3534]">
                      {new Date(quotation.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                       <Globe className="h-4 w-4 text-slate-300" />
                       <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Origin</span>
                    </div>
                    <span className="text-[11px] font-bold text-[#1D3534] uppercase tracking-tight">{quotation.enquiry.client.country || "UAE"}</span>
                  </div>
              </div>
            </CardContent>
          </Card>

          {/* Resource Control */}
          <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                 <Activity className="h-4 w-4 text-[#17686F]" /> Action Matrix
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10">
              <div className="text-red-500 font-bold mb-4">DEBUG STATUS: '{quotation.status}'</div>
              <QuotationWorkflowActions 
                quotationId={quotation.id}
                currentStatus={quotation.status}
                finalStatus={quotation.finalStatus}
                clientResponseStatus={quotation.clientResponse}
                enquiryId={quotation.enquiryId}
                version={quotation.version}
                isAdmin={isAdmin}
                admins={admins}
                employees={employees}
              />
              
              {quotation.approvalComments && (
                <div className="mt-8 p-6 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] text-slate-500">
                  <p className="font-black uppercase tracking-widest text-[9px] text-slate-300 mb-2">Protocol Notes:</p>
                  &quot;{quotation.approvalComments}&quot;
                </div>
              )}
            </CardContent>
          </Card>

          {/* Activity Timeline */}
          <div className="mt-8">
            <ActivityTimeline entityId={quotation.id} />
          </div>
        </div>
      </div>
    </div>
  )
}
