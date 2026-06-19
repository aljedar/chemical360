import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { QuotationForm, QuotationItem, ItemMaster } from "@/components/quotations/quotation-form"

export default async function NewQuotationPage({
  searchParams,
}: {
  searchParams: { enquiryId?: string; baseQuotationId?: string }
}) {
  if (!searchParams.enquiryId) {
    notFound()
  }

  const enquiry = await prisma.enquiry.findUnique({
    where: { id: searchParams.enquiryId },
    include: { client: { select: { id: true, name: true, clientCode: true, country: true, website: true } } }
  })

  if (!enquiry || (enquiry.status !== "APPROVED" && enquiry.status !== "QUOTED")) {
    if (!enquiry) return notFound()
  }

  let initialItems: QuotationItem[] | undefined = undefined
  let initialData: any = undefined
  if (searchParams.baseQuotationId) {
    const baseQuotation = await prisma.quotation.findUnique({
      where: { id: searchParams.baseQuotationId },
      include: { quotationItems: true }
    })
    if (baseQuotation) {
      initialItems = baseQuotation.quotationItems.map(item => ({
        itemCode: item.itemCode,
        name: item.name,
        unit: item.unit || "PCS",
        qty: item.qty,
        unitPrice: item.unitPrice
      }))
      initialData = {
        paymentTerms: baseQuotation.paymentTerms,
        deliveryTerms: baseQuotation.deliveryTerms,
        leadTime: baseQuotation.leadTime,
        validity: baseQuotation.validity,
        remarks: baseQuotation.remarks
      }
    }
  }

  const itemMasters = await prisma.itemMaster.findMany({
    where: { isNonSellable: false },
    orderBy: { itemCode: 'asc' },
    select: { itemCode: true, description: true, drawingNo: true, revision: true, unit: true, sellingPrice: true }
  })

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-extrabold text-[#1D3534] tracking-tight">
          {searchParams.baseQuotationId ? "Revise Quotation" : "Create Quotation"}
        </h2>
        <div className="flex items-center gap-2 mt-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Target Enquiry Protocol:</p>
          <p className="text-[11px] font-black uppercase tracking-widest text-[#17686F]">{enquiry.description === "Auto-generated for Direct Quotation" ? "DIRECT QUOTE" : enquiry.enquiryNumber}</p>
        </div>
      </div>

      <QuotationForm 
        enquiryId={enquiry.id} 
        initialItems={initialItems}
        initialData={initialData}
        itemMasters={itemMasters as ItemMaster[]}
        baseQuotationId={searchParams.baseQuotationId}
      />
    </div>
  )
}
