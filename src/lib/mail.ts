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
  }),
  vatFilingReminder: ({
    periodName,
    startDate,
    endDate,
    deadlineDate,
    salesVat,
    purchasesVat,
    expensesVat,
    netVatDue,
    daysLeft,
  }: {
    periodName: string
    startDate: string
    endDate: string
    deadlineDate: string
    salesVat: number
    purchasesVat: number
    expensesVat: number
    netVatDue: number
    daysLeft: number
  }) => {
    const isRefundable = netVatDue < 0
    const netFormatted = Math.abs(netVatDue).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    const appUrl = process.env.NEXTAUTH_URL || 'https://arcsystem.jsfgroups.com'
    const reportUrl = `${appUrl}/dashboard/accounts/reports/vat-return`

    return {
      subject: `[REMINDER] UAE VAT Return Filing Due in ${daysLeft} Days (${periodName}) – Jedar Steel Factory`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 620px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; background: #ffffff;">
          <div style="background-color: #17686F; color: white; padding: 24px; text-align: center;">
            <h1 style="margin: 0; font-size: 20px; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 700;">UAE VAT Return 201 Reminder</h1>
            <p style="margin: 6px 0 0; font-size: 13px; opacity: 0.9;">Jedar Steel Factory L.L.C • TRN: 100293847500003</p>
          </div>
          
          <div style="padding: 28px 24px; color: #1e293b; line-height: 1.6;">
            <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 14px 18px; margin-bottom: 20px;">
              <p style="margin: 0; font-weight: bold; color: #92400e; font-size: 14px;">
                ⚠️ Statutory Filing Deadline: <span style="text-decoration: underline;">${deadlineDate}</span> (${daysLeft} days remaining)
              </p>
              <p style="margin: 4px 0 0; font-size: 12px; color: #b45309;">
                Tax Period: <strong>${startDate}</strong> to <strong>${endDate}</strong> (${periodName})
              </p>
            </div>

            <p style="font-size: 14px; margin-top: 0;">
              Dear Accounts Team,
            </p>
            <p style="font-size: 13px; color: #475569;">
              This is an official automated reminder that the quarterly UAE VAT Return Form 201 for <strong>${periodName}</strong> is due for submission to the Federal Tax Authority (FTA) within <strong>${daysLeft} days</strong>.
            </p>

            <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin: 20px 0;">
              <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
                <tr>
                  <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Output VAT (Sales):</td>
                  <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0f172a;">AED ${salesVat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Input VAT (Purchases):</td>
                  <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0f172a;">AED ${purchasesVat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr>
                  <td style="padding: 8px 0; color: #64748b; font-weight: 600;">Input VAT (Expenses):</td>
                  <td style="padding: 8px 0; text-align: right; font-weight: 700; color: #0f172a;">AED ${expensesVat.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                </tr>
                <tr style="border-top: 2px solid #cbd5e1;">
                  <td style="padding: 12px 0 4px; font-weight: 800; font-size: 14px; color: #0f172a;">
                    ${isRefundable ? 'Net VAT Refundable:' : 'Net VAT Payable to FTA:'}
                  </td>
                  <td style="padding: 12px 0 4px; text-align: right; font-weight: 800; font-size: 16px; color: ${isRefundable ? '#16a34a' : '#dc2626'};">
                    AED ${netFormatted} ${isRefundable ? '(Refund)' : ''}
                  </td>
                </tr>
              </table>
            </div>

            <div style="text-align: center; margin: 28px 0 16px;">
              <a href="${reportUrl}" 
                 style="background-color: #17686F; color: white; padding: 12px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em;">
                Open VAT Return in ARC System
              </a>
            </div>

            <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 20px;">
              Please review all posted journals, export the official FTA Form 201 PDF, and complete submission on the EmaraTax portal before the deadline to prevent statutory late penalties.
            </p>
          </div>

          <div style="background-color: #f8fafc; padding: 14px; text-align: center; color: #94a3b8; font-size: 11px; border-top: 1px solid #e2e8f0;">
            © 2026 Jedar Steel Factory L.L.C · ARC Taxation &amp; Compliance Engine
          </div>
        </div>
      `
    }
  }
}
