import { Resend } from 'resend'

export interface Attachment {
  filename: string
  content: Buffer | string
}

export interface SendEmailParams {
  to: string | string[]
  cc?: string[]
  from?: string
  subject: string
  html: string
  attachments?: Attachment[]
}

export async function sendEmail({ to, cc, from, subject, html, attachments }: SendEmailParams) {
  const apiKey = process.env.RESEND_API_KEY
  const sender = from || process.env.RESEND_FROM_EMAIL || 'JSF Operations <info@jsf.ae>'

  const toList = Array.isArray(to) ? to : [to]

  if (!apiKey || apiKey === "re_123") {
    console.log(`[MOCK EMAIL] From: ${sender} | To: ${toList.join(', ')} ${cc ? '| CC: ' + cc.join(', ') : ''} | Subject: ${subject}`)
    return { success: true, mock: true }
  }

  const resend = new Resend(apiKey)

  try {
    const payload: any = {
      from: sender,
      to: toList,
      subject,
      html,
    }

    if (cc && cc.length > 0) {
      payload.cc = cc
    }

    if (attachments && attachments.length > 0) {
      payload.attachments = attachments.map(att => ({
        filename: att.filename,
        content: typeof att.content === 'string' ? Buffer.from(att.content).toString('base64') : att.content.toString('base64')
      }))
    }

    const { data, error } = await resend.emails.send(payload)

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
  quotationToClient: ({
    contactName,
    quotationNumber,
    revision
  }: {
    contactName: string
    quotationNumber: string
    revision: number | string
  }) => {
    const revStr = `[REV${revision}]`
    const refCode = `${quotationNumber} ${revStr}`
    return {
      subject: `[JSF] – Quotation – ${refCode}`,
      html: `
        <div style="font-family: Arial, sans-serif; font-size: 14px; color: #333333; line-height: 1.6;">
          <p>Dear ${contactName},</p>
          <p>Thank you very much for your enquiry and for giving us the opportunity to submit our quotation.</p>
          <p>Please find attached our quotation under the reference code <strong>${refCode}</strong>. The quotation has been prepared based on the requirements and information provided in your enquiry.</p>
          <p>Should you have any questions, require clarification, or wish to discuss any aspect of our quotation, please do not hesitate to contact us.</p>
          <br />
          <p style="font-size: 12px; color: #777777;">This is an automatically generated message for your information.</p>
        </div>
      `,
      defaultCc: ['raphael@jsf.ae', 'engineering@jsf.ae', 'accounts@jsf.ae']
    }
  },
  purchaseOrderToSupplier: ({
    contactName,
    poNumber,
    revision
  }: {
    contactName: string
    poNumber: string
    revision: number | string
  }) => {
    const revStr = `[REV${revision}]`
    const refCode = `${poNumber} ${revStr}`
    return {
      subject: `[JSF] – Purchase Order – ${refCode}`,
      html: `
        <div style="font-family: Arial, sans-serif; font-size: 14px; color: #333333; line-height: 1.6;">
          <p>Dear ${contactName},</p>
          <p>Please find attached our Purchase Order <strong>${refCode}</strong> for the requested materials and/or services.</p>
          <p>Kindly refer to the Purchase Order for the applicable specifications, requirements, delivery details, and remarks.</p>
          <p>We would appreciate confirmation of receipt of this Purchase Order by email.</p>
          <p>Should you have any questions or require any clarification, please do not hesitate to contact us.</p>
          <br />
          <p style="font-size: 12px; color: #777777;">This is an automatically generated message for your information.</p>
        </div>
      `,
      defaultCc: ['raphael@jsf.ae', 'procurement@jsf.ae', 'accounts@jsf.ae']
    }
  },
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
