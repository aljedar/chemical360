"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { CheckCircle } from "lucide-react"
import { updateInvoiceStatus } from "@/app/actions/invoice"
import { toast } from "sonner"

export function ApproveProformaButton({ invoiceId }: { invoiceId: string }) {
  const [loading, setLoading] = useState(false)

  const handleApprove = async () => {
    setLoading(true)
    try {
      await updateInvoiceStatus(invoiceId, "APPROVED")
      toast.success("Proforma Invoice marked as APPROVED!")
    } catch (error: any) {
      toast.error(error.message || "Failed to approve")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button 
      onClick={handleApprove} 
      disabled={loading}
      className="bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-emerald-600/20"
    >
      <CheckCircle className="h-4 w-4" />
      {loading ? "Approving..." : "Mark as Approved"}
    </Button>
  )
}
