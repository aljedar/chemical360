"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Mail, Loader2 } from "lucide-react"
import { toast } from "sonner"

export function SendAcknowledgementButton({ enquiryId }: { enquiryId: string }) {
  const [isSending, setIsSending] = React.useState(false)

  const handleSend = async () => {
    setIsSending(true)
    try {
      const res = await fetch(`/api/enquiries/${enquiryId}/send-ack`, {
        method: "POST",
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Failed to send email")
      }

      toast.success("Acknowledgement Email Sent!", {
        description: "The client has been successfully notified."
      })
    } catch (error: any) {
      toast.error("Email Delivery Failed", {
        description: error.message
      })
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Button
      onClick={handleSend}
      disabled={isSending}
      className="h-12 rounded-2xl bg-[#17686F] hover:bg-[#114f54] text-white font-bold text-[11px] uppercase tracking-widest px-6 shadow-md transition-all gap-2"
    >
      {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
      {isSending ? "Sending..." : "Send Acknowledgement"}
    </Button>
  )
}
