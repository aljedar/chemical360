import * as React from "react"

interface EnquiryAcknowledgementEmailProps {
  contactName: string
  enquiryCode: string
}

export const EnquiryAcknowledgementEmail: React.FC<Readonly<EnquiryAcknowledgementEmailProps>> = ({
  contactName,
  enquiryCode,
}) => (
  <div style={{ fontFamily: "Arial, sans-serif", color: "#000", lineHeight: "1.6", fontSize: "14px" }}>
    <p>Dear <strong>{contactName}</strong>,</p>

    <p>
      Thank you very much for your recent enquiry. We appreciate your interest and would like to confirm that we have successfully received your request.
    </p>

    <p>
      Your enquiry has been registered under the reference code <strong>[{enquiryCode}]</strong>. Our team is currently reviewing the details and will get back to you as soon as possible with the relevant information or assistance.
    </p>

    <p>
      Should you have any further questions in the meantime, please do not hesitate to contact us.
    </p>

    <p>
      This is an automatically generated message for your information.
    </p>

    <div style={{ marginTop: "32px", paddingTop: "16px", borderTop: "1px solid #e2e8f0", fontSize: "12px", color: "#475569" }}>
      <p style={{ margin: "0 0 4px", fontWeight: "bold", color: "#17686F" }}>Rockany Construction Chemicals (RCC)</p>
      <p style={{ margin: "0 0 2px" }}>P.O. Box 4462, New Industrial Area, Um Al Quwain, U.A.E.</p>
      <p style={{ margin: "0 0 2px" }}>Phone: +971 6 534 4172 | Mobile: +971 56 460 2301 | Fax: +971 6 534 4173</p>
      <p style={{ margin: 0 }}>Email: info@rockanyplus.com | Website: www.rockanyplus.com</p>
    </div>
  </div>
)

export default EnquiryAcknowledgementEmail
