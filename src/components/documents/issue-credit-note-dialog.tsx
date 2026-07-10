"use client"
import * as React from "react"
import { useState } from "react"
import { issueCreditNote } from "@/app/actions/invoice"
import { Button } from "@/components/ui/button"
import { FileMinus2, AlertCircle } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog"

export function IssueCreditNoteDialog({ invoice }: { invoice: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [open, setOpen] = useState(false)

  async function handleIssue() {
    setIsPending(true)
    try {
      const res: any = await issueCreditNote(invoice.id)
      if (res.success) {
        toast.success("Credit Note issued successfully")
        setOpen(false)
        router.push("/dashboard/invoices/" + res.creditNoteId)
      } else {
        toast.error(res.error || "Failed to issue credit note")
      }
    } catch (e: any) {
      toast.error(e.message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-rose-200 text-rose-700 bg-rose-50 hover:bg-rose-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
          <FileMinus2 className="h-4 w-4" /> Issue Credit Note
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-[2.5rem] p-10 border-0 shadow-2xl bg-white">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-2xl font-black text-rose-600 tracking-tight">Issue Credit Note</DialogTitle>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-2">
            For Invoice {invoice.invoiceNumber}
          </p>
        </DialogHeader>

        <div className="space-y-6">
          <div className="relative w-full rounded-lg border border-rose-100 bg-rose-50 p-4 text-rose-800">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 mt-0.5" />
              <div>
                <h5 className="mb-1 font-bold uppercase tracking-widest text-[10px] leading-none text-rose-800">Warning</h5>
                <div className="text-xs font-medium text-rose-800/80">
                  This will generate a Credit Note for the full amount (AED {invoice.amount.toLocaleString()}) to reverse the revenue on the ledger. This action cannot be undone.
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-4">
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleIssue} disabled={isPending} className="bg-rose-600 hover:bg-rose-700 text-white">
              {isPending ? "Issuing..." : "Confirm & Issue"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
