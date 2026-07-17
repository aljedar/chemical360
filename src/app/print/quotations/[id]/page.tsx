/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { QuotationView } from "@/components/documents/quotation-view"

import { getSystemSettings } from "@/app/actions/settings"

export const dynamic = "force-dynamic"

export default async function QuotationPrintPage({ params }: { params: { id: string } }) {
  const quotation = await prisma.quotation.findUnique({
    where: { id: params.id },
    include: {
      enquiry: { include: { client: true } },
      quotationItems: true,
    }
  })
  const settings = await getSystemSettings()

  if (!quotation) {
    notFound()
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <QuotationView quotation={quotation} settings={settings} />
    </div>
  )
}
