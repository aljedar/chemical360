"use client"

import * as React from "react"
import { useState } from "react"
import { createTaxInvoiceFromDO } from "@/app/actions/invoice"
import { Button } from "@/components/ui/button"
import { FileText, CheckCircle2, FileCheck2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

export function GenerateTaxInvoiceButton({ 
  doId, 
  jobOrderId,
  amount
}: { 
  doId: string, 
  jobOrderId: string,
  amount: number
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)
  const [remarks, setRemarks] = useState("- CDC (100 % payment by cheque on delivery).")

  async function handleGenerate() {
    setIsPending(true)
    try {
      const invoice = await createTaxInvoiceFromDO(doId, jobOrderId, amount, remarks)
      toast.success("Tax Invoice generated successfully")
      setOpen(false)
      router.push(`/dashboard/invoices/${invoice.id}`)
    } catch (error: any) {
      toast.error(error.message || "Failed to generate Tax Invoice")
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          className="rounded-2xl h-14 px-8 border-[#17686F]/20 text-[#17686F] hover:bg-[#17686F]/5 hover:border-[#17686F]/30 font-black uppercase text-[11px] tracking-[0.3em] gap-3 shadow-sm transition-all"
        >
          <FileCheck2 className="h-4 w-4" /> Issue Tax Invoice
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-[2.5rem] p-10 border-0 shadow-2xl bg-white">
        <DialogHeader className="mb-6">
          <div className="h-16 w-16 bg-gradient-to-br from-[#17686F]/10 to-[#008F72]/10 rounded-2xl flex items-center justify-center mb-6">
            <FileText className="h-8 w-8 text-[#17686F]" />
          </div>
          <DialogTitle className="text-2xl font-black text-[#1D3534] tracking-tight">Generate Tax Invoice</DialogTitle>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            Finalize Invoice Details
          </p>
        </DialogHeader>

        <div className="space-y-6">
          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Remarks (Beneficiary Details)</label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full min-h-[100px] py-4 px-4 rounded-2xl bg-slate-50 border border-slate-100 text-[#1D3534] focus:ring-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs outline-none resize-y"
              placeholder="e.g. CDC (100 % payment by cheque on delivery)."
            />
          </div>

          <div className="pt-4 grid grid-cols-2 gap-4">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="rounded-xl h-14 font-black uppercase tracking-widest text-[10px] text-slate-400 hover:text-slate-600 bg-slate-50 hover:bg-slate-100"
            >
              Cancel
            </Button>
            <Button
              onClick={handleGenerate}
              disabled={isPending}
              className="rounded-xl h-14 font-black uppercase tracking-widest text-[10px] bg-gradient-to-r from-[#17686F] to-[#008F72] hover:opacity-90 text-white shadow-xl shadow-[#17686F]/20 gap-2 border-0"
            >
              {isPending ? "Generating..." : "Generate"} <CheckCircle2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
