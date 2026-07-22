/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { getDeliveryOrder } from "@/app/actions/delivery-order"
import { ArrowLeft, FileText, Loader2 } from "lucide-react"
import Link from "next/link"
import { DeliveryNoteView } from "@/components/documents/delivery-note-view"
import { createTaxInvoiceFromDO } from "@/app/actions/invoice"
import { GenerateTaxInvoiceButton } from "@/components/documents/generate-tax-invoice-button"
import { SignDocumentDialog } from "@/components/documents/sign-document-dialog"
import { signDeliveryOrder } from "@/app/actions/delivery-order"
import { EditDeliveryOrderDialog } from "@/components/invoices/edit-delivery-order-dialog"

export default async function DeliveryOrderDetailPage({ params }: { params: { id: string } }) {
  const deliveryOrder = await getDeliveryOrder(params.id)

  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, name: true, email: true }
  })

  if (!deliveryOrder) {
    notFound()
  }

  return (
    <div className="space-y-12 py-4">
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-8">
          <Link href="/dashboard/invoices?tab=delivery-orders" className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               Delivery Note Audit
            </h1>
            <div className="flex items-center gap-4">
                <div className="h-[3px] w-12 bg-[#17686F]" />
                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                   {deliveryOrder.doNumber} {"//"} DISPATCH RECORD
                </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {deliveryOrder.invoices && deliveryOrder.invoices.length > 0 ? (
            <Link href={`/dashboard/invoices/${deliveryOrder.invoices[0].id}`} className="flex items-center gap-2 px-6 py-2.5 bg-[#17686F]/10 text-[#17686F] hover:bg-[#17686F]/20 rounded-xl font-black uppercase text-[10px] tracking-widest transition-colors">
              <FileText className="h-4 w-4" /> View Tax Invoice
            </Link>
          ) : (
            <GenerateTaxInvoiceButton 
              doId={deliveryOrder.id} 
              jobOrderId={deliveryOrder.jobOrderId}
              amount={deliveryOrder.jobOrder.items.reduce((sum: number, i: any) => sum + (i.unitPrice * (deliveryOrder.items.find((di: any) => di.jobOrderItemId === i.id)?.qtyDelivered || 0)), 0)}
            />
          )}
          {deliveryOrder.status !== "SUPERSEDED" && deliveryOrder.status !== "REVISED" && (
            <>
              {deliveryOrder.status === "ISSUED" ? (
                <EditDeliveryOrderDialog 
                  existingDo={{...deliveryOrder, jobOrder: deliveryOrder.jobOrder}} 
                  customTrigger={
                    <button className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-black uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl flex items-center gap-2 border border-emerald-200 transition-colors">
                      Revise DO
                    </button>
                  } 
                />
              ) : (
                <SignDocumentDialog 
                  documentType="Delivery Order"
                  admins={admins}
                  documentNumber={deliveryOrder.doNumber.split(' REV')[0]}
                  currentName={deliveryOrder.authorizedByName || undefined}
                  currentSignature={deliveryOrder.authorizedBySignature || undefined}
                  status={deliveryOrder.status}
                  revision={deliveryOrder.revision}
                  onSign={async (data) => {
                    "use server"
                    return await signDeliveryOrder(deliveryOrder.id, data)
                  }}
                  onRevise={async () => {
                    "use server"
                    return { success: false, error: "Use dedicated revise button" }
                  }}
                />
              )}
            </>
          )}
          <Badge className="rounded-xl bg-background border border-slate-200 text-slate-900 font-black uppercase text-[10px] tracking-widest px-6 py-2.5 shadow-sm">
            {deliveryOrder.status}
          </Badge>
        </div>
      </div>

      <div className="print:m-0">
        <DeliveryNoteView deliveryOrder={deliveryOrder} />
      </div>
    </div>
  )
}
