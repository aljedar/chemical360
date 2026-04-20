export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { DeliveryOrderDocument } from "@/components/job-orders/delivery-order-document"
import { NextResponse } from "next/server"

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { prisma } = await import("@/lib/prisma");
  const jobOrder = await prisma.jobOrder.findUnique({
    where: { id: params.id },
    include: {
      quotation: {
        include: {
          quotationItems: true,
          enquiry: {
            include: { client: true }
          }
        }
      }
    }
  })

  if (!jobOrder) {
    return new NextResponse("Job Order not found", { status: 404 })
  }

  const stream = await renderToStream(<DeliveryOrderDocument jobOrder={jobOrder} />)
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return new NextResponse(stream as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="DO-${jobOrder.id.slice(0, 8)}.pdf"`,
    },
  })
}
