"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { FileText, Loader2 } from "lucide-react"
import { createTaxInvoiceFromDO } from "@/app/actions/invoice"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function GenerateTaxInvoiceButton({ doId, jobOrderId, amount }: { doId: string, jobOrderId: string, amount: number }) {
    const [loading, setLoading] = useState(false)
    const router = useRouter()

    const handleGenerate = async () => {
        setLoading(true)
        try {
            const invoice = await createTaxInvoiceFromDO(doId, jobOrderId, amount)
            toast.success("Tax Invoice generated successfully")
            router.push(`/dashboard/invoices/${invoice.id}`)
        } catch (error: any) {
            toast.error(error.message || "Failed to generate tax invoice")
        } finally {
            setLoading(false)
        }
    }

    return (
        <Button 
            onClick={handleGenerate}
            disabled={loading}
            className="rounded-xl bg-[#17686F] text-white font-black uppercase text-[10px] tracking-widest gap-2 h-10 px-6 shadow-xl shadow-[#17686F]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
            Generate Tax Invoice
        </Button>
    )
}
