"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Send } from "lucide-react"
import { updateInvoiceStatus } from "@/app/actions/invoice"
import { toast } from "sonner"

export function MarkSentButton({ invoiceId }: { invoiceId: string }) {
  const [loading, setLoading] = useState(false)

  const handleMarkSent = async () => {
    setLoading(true)
    try {
      await updateInvoiceStatus(invoiceId, "SENT")
      toast.success("Invoice marked as SENT! Accounting journals updated.")
    } catch (error: any) {
      toast.error(error.message || "Failed to mark as sent")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button 
      onClick={handleMarkSent} 
      disabled={loading}
      className="bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-[#17686F]/20"
    >
      <Send className="h-4 w-4" />
      {loading ? "Sending..." : "Mark as Sent"}
    </Button>
  )
}
