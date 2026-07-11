/* eslint-disable @typescript-eslint/no-explicit-any */
import { getDeliveryOrder } from "@/app/actions/delivery-order"
import { notFound } from "next/navigation"
import { DeliveryNoteView } from "@/components/documents/delivery-note-view"

export const dynamic = "force-dynamic"

export default async function DeliveryOrderPrintPage({ params }: { params: { id: string } }) {
  const deliveryOrder = await getDeliveryOrder(params.id)

  if (!deliveryOrder) {
    notFound()
  }

  return (
    <div className="w-full min-h-screen bg-white">
      <DeliveryNoteView deliveryOrder={deliveryOrder} />
    </div>
  )
}
