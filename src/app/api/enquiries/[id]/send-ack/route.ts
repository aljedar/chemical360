import { NextResponse } from "next/server"
import { Resend } from "resend"
import { render } from "@react-email/render"
import { prisma } from "@/lib/prisma"
import { getServerSession } from "next-auth/next"
import { authOptions } from "@/lib/auth"
import EnquiryAcknowledgementEmail from "@/components/emails/enquiry-acknowledgement"

const resend = new Resend(process.env.RESEND_API_KEY || "dummy")

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session?.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const enquiry = await prisma.enquiry.findUnique({
      where: { id: params.id },
      include: {
        client: true,
      }
    })

    if (!enquiry) {
      return NextResponse.json({ error: "Enquiry not found" }, { status: 404 })
    }

    if (!enquiry.client?.email) {
      return NextResponse.json({ error: "Client email is missing" }, { status: 400 })
    }

    const htmlContent = await render(
      EnquiryAcknowledgementEmail({
        contactName: enquiry.client.name || "Valued Client",
        enquiryCode: enquiry.enquiryNumber || params.id,
      })
    )

    const { data, error } = await resend.emails.send({
      from: process.env.RESEND_FROM_EMAIL || "Rockany Construction Chemicals <info@rockanyplus.com>",
      to: [enquiry.client.email],
      subject: `[RCC] - Enquiry - ${enquiry.enquiryNumber || params.id}`,
      html: htmlContent,
    })

    if (error) {
      console.error("[RESEND_ERROR]", error)
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    // Optionally record in database that an email was sent here
    // await prisma.enquiryActivity.create(...)

    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[SEND_ACK_POST]", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
