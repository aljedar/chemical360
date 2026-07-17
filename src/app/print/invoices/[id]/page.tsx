/* eslint-disable @typescript-eslint/no-explicit-any */
import { getInvoice } from "@/app/actions/invoice"
import { notFound } from "next/navigation"
import { TaxInvoiceView } from "@/components/documents/tax-invoice-view"
import { ProformaInvoiceView } from "@/components/documents/proforma-invoice-view"
import { getSystemSettings } from "@/app/actions/settings"

export const dynamic = "force-dynamic"

export default async function InvoicePrintPage({ params }: { params: { id: string } }) {
  const invoice = await getInvoice(params.id)
  const settings = await getSystemSettings()

  if (!invoice) {
    notFound()
  }

  const isTax = invoice.type === "TAX"

  return (
    <div className="w-full min-h-screen bg-white">
      {isTax ? (
        <TaxInvoiceView invoice={invoice} settings={settings} />
      ) : (
        <ProformaInvoiceView invoice={invoice} settings={settings} />
      )}
    </div>
  )
}
