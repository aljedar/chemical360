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

    <div style={{ marginTop: "40px", paddingTop: "20px" }}>
      <img
        src="https://arc-lake-psi.vercel.app/email-signature.png"
        alt="JSF Signature"
        style={{ width: "100%", maxWidth: "600px", height: "auto", display: "block" }}
      />
    </div>
  </div>
)

export default EnquiryAcknowledgementEmail
