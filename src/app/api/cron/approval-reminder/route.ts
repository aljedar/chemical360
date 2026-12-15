import { prisma } from "@/lib/prisma"
import { sendEmail } from "@/lib/mail"
import { NextResponse } from "next/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  // Verify Cron Secret if needed
  const cronSecret = process.env.CRON_SECRET
  const authHeader = request.headers.get('authorization')
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)

  try {
    const pendingQuotations = await prisma.quotation.findMany({
      where: {
        status: "AWAITING_APPROVAL",
        updatedAt: {
          lt: twentyFourHoursAgo
        }
      },
      include: {
        enquiry: true
      }
    })

    if (pendingQuotations.length === 0) {
      return NextResponse.json({ message: "No pending approvals older than 24 hours" })
    }

    const admins = await prisma.user.findMany({
      where: {
        role: "ADMIN"
      }
    })

    const results = []

    for (const quote of pendingQuotations) {
      for (const admin of admins) {
        if (admin.email) {
          await sendEmail({
            to: admin.email,
            subject: `REMINDER: Quotation Approval Pending > 24h (${quote.enquiry.enquiryNumber})`,
            html: `
              <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
                <div style="background-color: #1D3534; color: white; padding: 24px; text-align: center;">
                  <h1 style="margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.1em;">Approval Reminder</h1>
                </div>
                <div style="padding: 32px; color: #1e293b; line-height: 1.6;">
                  <p>This is a reminder that the following quotation has been awaiting management approval for more than 24 hours.</p>
                  
                  <div style="background-color: #f8fafc; border-radius: 8px; padding: 20px; margin: 24px 0;">
                    <table style="width: 100%; border-collapse: collapse;">
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 12px; font-weight: bold; text-transform: uppercase;">Quotation ID</td>
                        <td style="padding: 8px 0; color: #1D3534; font-weight: bold;">QUT-${quote.id.slice(0, 8).toUpperCase()}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 12px; font-weight: bold; text-transform: uppercase;">Enquiry</td>
                        <td style="padding: 8px 0; color: #1D3534; font-weight: bold;">${quote.enquiry.enquiryNumber}</td>
                      </tr>
                      <tr>
                        <td style="padding: 8px 0; color: #64748b; font-size: 12px; font-weight: bold; text-transform: uppercase;">Submitted On</td>
                        <td style="padding: 8px 0; color: #1D3534; font-weight: bold;">${new Date(quote.updatedAt).toLocaleString()}</td>
                      </tr>
                    </table>
                  </div>

                  <div style="text-align: center; margin-top: 32px;">
                    <a href="${process.env.NEXTAUTH_URL}/dashboard/quotations/${quote.id}" 
                       style="background-color: #17686F; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; text-transform: uppercase; font-size: 12px; letter-spacing: 0.1em;">
                      View & Authorize
                    </a>
                  </div>
                </div>
                <div style="background-color: #f8fafc; padding: 16px; text-align: center; color: #94a3b8; font-size: 10px; border-top: 1px solid #e2e8f0;">
                  © 2026 Rockany Construction Chemicals · CHEMICAL 360 PROTOCOL REMINDER SYSTEM
                </div>
              </div>
            `
          })
        }
      }
      results.push(quote.id)
    }

    return NextResponse.json({ 
      message: `Sent ${results.length * admins.length} reminders for ${results.length} quotations`,
      quotations: results
    })

  } catch (error) {
    console.error("Cron Error:", error)
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 })
  }
}
