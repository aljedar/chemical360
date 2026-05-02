"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { createInvoice } from "@/app/actions/invoice"
import { CreditCard, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function GenerateInvoiceButton({ joId, hasInvoice }: { joId: string, hasInvoice: boolean }) {
  const [loading, setLoading] = React.useState(false)
  const router = useRouter()

  async function handleGenerate() {
    setLoading(true)
    try {
      const inv = await createInvoice(joId)
      toast.success("Invoice generated successfully")
      router.push(`/dashboard/invoices/${inv.id}`)
    } catch {
      toast.error("Failed to generate invoice")
    } finally {
      setLoading(false)
    }
  }

  if (hasInvoice) {
    return (
      <Button disabled variant="outline" className="w-full rounded-none uppercase text-[10px] font-bold">
         Invoice Generated
      </Button>
    )
  }

  return (
    <Button 
      className="w-full rounded-[1.5rem] h-14 uppercase text-[10px] font-black tracking-[0.2em] bg-gradient-to-r from-[#17686F] to-[#008F72] text-white shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/50 hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 ease-out border-0" 
      onClick={handleGenerate}
      disabled={loading}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin mr-3" /> : <CreditCard className="h-4 w-4 mr-3" />}
      Generate Final Invoice
    </Button>
  )
}
