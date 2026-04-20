import { Resend } from 'resend'

export async function sendEmail({ to, subject, html }: { to: string, subject: string, html: string }) {
  const apiKey = process.env.RESEND_API_KEY
  
  if (!apiKey || apiKey === "re_123") {
    console.log(`[MOCK EMAIL] To: ${to} | Subject: ${subject}`)
    return { success: true, mock: true }
  }

  const resend = new Resend(apiKey)

  try {
    const { data, error } = await resend.emails.send({
      from: 'JAF ARC CRM <notifications@resend.dev>',
      to: [to],
      subject,
      html,
    })

    if (error) {
      console.error("Resend Error:", error)
      return { success: false, error }
    }

    return { success: true, data }
  } catch (error) {
    console.error("Mail Exception:", error)
    return { success: false, error }
  }
}

export const emailTemplates = {
  enquiryApproved: (enquiryNumber: string, clientName: string) => ({
    subject: `Enquiry Approved: ${enquiryNumber}`,
    html: `
      <h2>Enquiry Approved</h2>
      <p>The enquiry <strong>${enquiryNumber}</strong> for <strong>${clientName}</strong> has been approved.</p>
      <p>Prospective job order creation is now available.</p>
    `
  }),
  quotationSent: (quoteNumber: string, amount: number) => ({
    subject: `New Quotation: ${quoteNumber}`,
    html: `
      <h2>Quotation Details</h2>
      <p>A new quotation <strong>${quoteNumber}</strong> has been generated for a total of <strong>AED ${amount.toFixed(2)}</strong>.</p>
      <p>Please review and provide feedback for production scheduling.</p>
    `
  }),
  jobCompleted: (jobId: string) => ({
    subject: `Production Completed: JO-${jobId.slice(0, 8).toUpperCase()}`,
    html: `
      <h2>Job Order Finalized</h2>
      <p>Production for Job Order <strong>JO-${jobId.slice(0, 8).toUpperCase()}</strong> is now complete.</p>
      <p>Quality check passed. Ready for billing and dispatch.</p>
    `
  }),
  invoiceIssued: (invoiceNumber: string, amount: number) => ({
    subject: `Invoice Issued: ${invoiceNumber}`,
    html: `
      <h2>New Invoice</h2>
      <p>Invoice <strong>${invoiceNumber}</strong> for <strong>AED ${amount.toFixed(2)}</strong> has been issued.</p>
      <p>Payment terms apply as per the agreed contract.</p>
    `
  })
}
