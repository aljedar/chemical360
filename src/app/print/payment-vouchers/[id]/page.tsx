import { getVendorPaymentById } from "@/app/actions/vendor"
import { notFound } from "next/navigation"
import { PaymentVoucherView } from "@/components/documents/payment-voucher-view"

export const dynamic = "force-dynamic"

export default async function PaymentVoucherPrintPage({ params }: { params: { id: string } }) {
  const payment = await getVendorPaymentById(params.id)

  if (!payment) {
    notFound()
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <PaymentVoucherView payment={payment as any} hideActions={true} />
    </div>
  )
}
