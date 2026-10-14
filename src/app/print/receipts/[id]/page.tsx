import { getPaymentReceiptById } from "@/app/actions/payments"
import { notFound } from "next/navigation"
import { ReceiptVoucherView } from "@/components/documents/receipt-voucher-view"

export const dynamic = "force-dynamic"

export default async function ReceiptVoucherPrintPage({ params }: { params: { id: string } }) {
  const receipt = await getPaymentReceiptById(params.id)

  if (!receipt) {
    notFound()
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <ReceiptVoucherView receipt={receipt as any} hideActions={true} />
    </div>
  )
}
