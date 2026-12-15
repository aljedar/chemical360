"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { SendEmailDialog } from "@/components/common/send-email-dialog"
import { sendPurchaseOrderToSupplier } from "@/app/actions/procurement"
import { Send } from "lucide-react"

interface POSendToSupplierButtonProps {
  poId: string
  poNumber: string
  revision: number
  supplierName: string
  supplierEmail: string
  controlStatus?: string
}

export function POSendToSupplierButton({
  poId,
  poNumber,
  revision,
  supplierName,
  supplierEmail,
}: POSendToSupplierButtonProps) {
  const [open, setOpen] = React.useState(false)

  const subject = `[JSF] – Purchase Order – ${poNumber} [REV${revision}]`
  const bodyText = `Dear ${supplierName || "Supplier Contact"},

Please find attached our Purchase Order ${poNumber} [REV${revision}] for the requested materials and/or services.

Kindly refer to the Purchase Order for the applicable specifications, requirements, delivery details, and remarks.

We would appreciate confirmation of receipt of this Purchase Order by email.

Should you have any questions or require any clarification, please do not hesitate to contact us.

This is an automatically generated message for your information.`

  const defaultCc = ["raphael@jsf.ae", "procurement@jsf.ae", "accounts@jsf.ae"]

  const handleConfirmSend = async (ccEmails: string[]) => {
    return await sendPurchaseOrderToSupplier(poId, ccEmails)
  }

  return (
    <>
      <Button
        onClick={() => setOpen(true)}
        className="rounded-2xl h-14 px-6 bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-[10px] tracking-widest shadow-xl shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all hover:scale-[1.02] active:scale-[0.98]"
      >
        <Send className="h-4 w-4" />
        Send to Supplier
      </Button>

      <SendEmailDialog
        open={open}
        onOpenChange={setOpen}
        title="Send Purchase Order to Supplier"
        documentRef={`${poNumber} [REV${revision}]`}
        recipientName={supplierName}
        recipientEmail={supplierEmail}
        defaultCc={defaultCc}
        subject={subject}
        bodyText={bodyText}
        onConfirm={handleConfirmSend}
      />
    </>
  )
}
