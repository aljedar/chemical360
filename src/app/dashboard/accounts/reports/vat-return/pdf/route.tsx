export const dynamic = "force-dynamic"
import { renderToStream } from "@react-pdf/renderer"
import { NextResponse } from "next/server"
import { VATReturnDocument } from "@/components/accounts/vat-return-document"
import { generateVATReturn } from "@/app/actions/tax"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"

export async function GET(request: Request) {
  try {
    const sessionAuth = await getServerSession(authOptions);
    if (!sessionAuth) {
      return new NextResponse(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
    }

    const { searchParams } = new URL(request.url)
    const startDateParam = searchParams.get('startDate')
    const endDateParam = searchParams.get('endDate')

    const now = new Date()
    const startDate = startDateParam ? new Date(startDateParam) : new Date(now.getFullYear(), now.getMonth(), 1)
    const endDate = endDateParam ? new Date(endDateParam) : new Date(now.getFullYear(), now.getMonth() + 1, 0)

    const data = await generateVATReturn(startDate, endDate)

    const stream = await renderToStream(
      <VATReturnDocument
        data={data}
        generatedAt={new Date()}
      />
    )

    return new NextResponse(stream as unknown as ReadableStream, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="VAT_Return_Form_201.pdf"`
      }
    })
  } catch (error) {
    console.error("VAT Return PDF Generation Error:", error)
    return new NextResponse(JSON.stringify({ error: "Failed to generate VAT Return PDF" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    })
  }
}
