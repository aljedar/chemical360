import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { ArrowLeft, Briefcase, FileText, Settings, Truck, Activity, Box, ArrowRight } from "lucide-react"
import Link from "next/link"
import { ProductionStatusActions, JobOrderItemsRegistry, OperationsChecklist } from "@/components/job-orders/production-controls"
import { AssignLeadDropdown } from "@/components/job-orders/assign-lead-dropdown"
import { GenerateInvoiceButton } from "@/components/job-orders/invoice-button"
import { DeliveryOrderDialog } from "@/components/job-orders/delivery-order-dialog"
import { ReviseJobOrderDialog } from "@/components/job-orders/revise-job-order-dialog"

export default async function JobOrderDetailPage({ params }: { params: { id: string } }) {
  const jobOrder = await prisma.jobOrder.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      quotation: {
        include: {
          enquiry: {
            include: { client: true }
          }
        }
      },
      boqItems: true,
      invoices: true,
      items: {
        include: {
          itemMaster: true,
          deliveryItems: true
        }
      },
      deliveryOrders: {
        include: {
          items: {
            include: {
              jobOrderItem: {
                include: { itemMaster: true }
              }
            }
          }
        },
        orderBy: { date: 'desc' }
      }
    }
})

  if (!jobOrder) {
    notFound()
  }

  const employees = await prisma.employee.findMany({
    orderBy: { name: 'asc' }
  })

  const availableItems = await prisma.itemMaster.findMany({
    select: {
      id: true,
      itemCode: true,
      description: true,
      family: true,
    },
    orderBy: { itemCode: 'asc' }
  })

  const mins = await prisma.materialIssueNotice.findMany({
    where: { linkType: "JOB_ORDER", linkId: jobOrder.id },
    orderBy: { date: 'desc' }
  })

  const existingInvoice = jobOrder.invoices[0]

  return (
    <div className="space-y-12 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard/job-orders" className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               Order Audit
            </h1>
            <div className="flex items-center gap-4">
               <div className="h-[3px] w-12 bg-[#17686F]" />
               <div className="flex flex-col gap-1">
                 <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                    {jobOrder.jobOrderNumber || `JO-${jobOrder.id.slice(0, 8).toUpperCase()}`} {"//"} {jobOrder.quotation?.enquiry?.client?.name || jobOrder.client?.name || "DIRECT ORDER"}
                 </p>
                 {jobOrder.clientPurchaseOrder && (
                   <p className="text-emerald-600/80 text-[9px] font-bold uppercase tracking-widest">
                     PO Ref: {jobOrder.clientPurchaseOrder}
                   </p>
                 )}
               </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
           <ReviseJobOrderDialog jobOrder={jobOrder} />
           <Badge className="rounded-xl bg-background border border-slate-200 text-slate-900 font-black uppercase text-[10px] tracking-widest px-6 py-2.5 shadow-sm">
              {jobOrder.status}
           </Badge>
        </div>
      </div>

      <div className="grid gap-12 md:grid-cols-3">
        <div className="md:col-span-2 space-y-12">
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-visible">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                 <Box className="h-4 w-4" /> Items to Manufacture
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <JobOrderItemsRegistry joId={jobOrder.id} initialItems={jobOrder.items} availableItems={availableItems} status={jobOrder.status} />
            </CardContent>
          </Card>

        </div>

        <div className="space-y-12">
          <Card className="rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/40 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-100 bg-slate-50/50 py-6 px-10">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                 <Briefcase className="h-4 w-4" /> Production Integrity
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 space-y-8">
              <div>
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8 mb-6">Control Checkpoints</label>
                <OperationsChecklist joId={jobOrder.id} initialOps={jobOrder.operations || "[]"} />
              </div>

              <Separator className="opacity-50" />

              <ProductionStatusActions joId={jobOrder.id} currentStatus={jobOrder.status} initialOps={jobOrder.operations || "[]"} />

              <Separator className="opacity-50" />

              {["COMPLETED", "PARTIAL DELIVERY", "DELIVERED"].includes(jobOrder.status) && (
                <>
                  <div className="space-y-4">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8">Dispatch History</label>
                    <div className="space-y-3">
                      {(jobOrder.deliveryOrders || []).filter((d: any) => d.status !== 'SUPERSEDED' && d.status !== 'REVISED').map((doNode: any) => (
                        <Link key={doNode.id} href={`/dashboard/delivery-orders/${doNode.id}`} className="block">
                           <div className="p-6 bg-slate-50 border border-slate-100 hover:border-[#17686F]/30 hover:bg-white transition-all group rounded-2xl flex items-center justify-between">
                               <div className="flex flex-col">
                                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(doNode.date).toLocaleDateString()}</span>
                                   <span className="text-xs font-black text-slate-900 mt-1 tracking-widest group-hover:text-[#17686F]">{doNode.doNumber.split(' REV')[0]}</span>
                               </div>
                               <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-[#17686F] group-hover:translate-x-1 transition-all" />
                           </div>
                        </Link>
                      ))}
                      {jobOrder.deliveryOrders.length === 0 && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center py-4">No shipments issued yet.</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8">Material Dispatches</label>
                    <div className="space-y-3">
                      {mins.map((min) => (
                        <Link key={min.id} href={`/dashboard/stock/audit?min=${min.minNumber}`} className="block">
                           <div className="p-4 bg-slate-50 border border-slate-100 hover:border-amber-500/30 hover:bg-white transition-all group rounded-xl flex items-center justify-between">
                               <div className="flex flex-col">
                                   <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{new Date(min.date).toLocaleDateString()}</span>
                                   <span className="text-xs font-black text-slate-900 mt-1 tracking-widest group-hover:text-amber-600">{min.minNumber}</span>
                               </div>
                               <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-amber-500 group-hover:translate-x-1 transition-all" />
                           </div>
                        </Link>
                      ))}
                      {mins.length === 0 && (
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center py-4">No materials issued.</p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-4">
                       <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block mb-2 underline decoration-slate-200 underline-offset-8">Dispatch Protocol</label>
                       <GenerateInvoiceButton joId={jobOrder.id} hasInvoice={!!existingInvoice} />
                       {existingInvoice && (
                          <Link href={`/dashboard/invoices/${existingInvoice.id}`} className="block">
                             <Button variant="outline" className="w-full rounded-xl h-14 uppercase text-[10px] font-black tracking-[0.2em] border-slate-200 text-slate-900 bg-white hover:text-[#17686F] transition-all duration-200 ease-out shadow-xl shadow-slate-200/20 hover:shadow-[#17686F]/10 hover:scale-[1.01] active:scale-[0.99]">
                                Audit Invoice {existingInvoice.invoiceNumber}
                             </Button>
                          </Link>
                       )}
                       <DeliveryOrderDialog 
                         joId={jobOrder.id} 
                         joItems={jobOrder.items} 
                         customTrigger={
                           <Button 
                             variant="outline" 
                             className="w-full rounded-xl h-14 uppercase text-[10px] font-black tracking-[0.2em] border-slate-200 text-slate-900 bg-white hover:text-[#17686F] transition-all duration-200 ease-out flex items-center justify-center gap-4 shadow-xl shadow-slate-200/20 hover:shadow-[#17686F]/10 hover:scale-[1.01] active:scale-[0.99]" 
                           >
                              <Truck className="h-4 w-4 opacity-40 group-hover:opacity-100" /> Prepare Delivery Note
                           </Button>
                         }
                       />
                  </div>
                </>
              )}

              {jobOrder.clientPurchaseOrder && (
                <div className="space-y-4">
                  <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8">Client Purchase Order</label>
                  <div className="p-6 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-3">
                     <div className="h-8 w-8 bg-[#17686F] text-white flex items-center justify-center rounded-lg text-[10px] font-black shadow-md shadow-[#17686F]/20">PO</div>
                     <span className="text-xs font-black text-slate-900 tracking-widest">{jobOrder.clientPurchaseOrder}</span>
                  </div>
                </div>
              )}

              <div className="space-y-4">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8">Registry Reference</label>
                <div className="flex items-center justify-between p-6 bg-slate-50 border border-slate-100 group rounded-2xl">
                   <div className="flex flex-col">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Quotation {jobOrder.quotation?.version ? `v${jobOrder.quotation.version}` : "N/A"}</span>
                      {jobOrder.quotationId ? (
                        <Link href={`/dashboard/quotations/${jobOrder.quotationId}`} className="text-xs font-black text-slate-900 mt-1 tracking-widest hover:text-[#17686F] transition-colors underline decoration-slate-300 underline-offset-4">
                          {jobOrder.quotation?.quotationNumber || "LINKED NODE"}
                        </Link>
                      ) : (
                        <span className="text-xs font-black text-slate-900 mt-1 tracking-widest">DIRECT PROTOCOL</span>
                      )}
                   </div>
                   {jobOrder.quotationId && (
                     <Link href={`/dashboard/quotations/${jobOrder.quotationId}`} className="h-10 w-10 bg-white border border-slate-200 flex items-center justify-center shadow-md rounded-xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/20 transition-all duration-200 ease-out active:scale-90">
                        <FileText className="h-4 w-4 text-slate-400 group-hover:text-[#17686F]" />
                     </Link>
                   )}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block">Enquiry Framework</label>
                <div className="p-8 bg-slate-50 border border-slate-100 space-y-4 rounded-[2rem]">
                  <div className="flex items-center gap-3">
                     <div className="h-8 w-8 bg-black text-white flex items-center justify-center rounded-lg text-[10px] font-black">EN</div>
                     {jobOrder.quotation?.enquiry ? (
                       <Link href={`/dashboard/enquiries/${jobOrder.quotation.enquiry.id}`} className="text-[11px] font-black uppercase text-slate-900 tracking-widest hover:text-[#17686F] transition-colors underline decoration-slate-300 underline-offset-4">
                         {jobOrder.quotation.enquiry.description === "Auto-generated for Direct Quotation" ? "DIRECT QUOTE" : jobOrder.quotation.enquiry.enquiryNumber}
                       </Link>
                     ) : (
                       <p className="text-[11px] font-black uppercase text-slate-900 tracking-widest">DIRECT ORDER</p>
                     )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed font-medium">
                    {jobOrder.quotation?.enquiry?.description || "This order was initiated directly without an external enquiry node."}
                  </p>
                </div>
              </div>

              <AssignLeadDropdown
                joId={jobOrder.id}
                currentAssignedId={jobOrder.assignedToId}
                currentAssignedName={jobOrder.assignedTo}
                employees={employees}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
