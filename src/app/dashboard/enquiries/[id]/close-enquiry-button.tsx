"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { XOctagon, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { closeEnquiry } from "@/app/actions/enquiry"

export function CloseEnquiryButton({ enquiry }: { enquiry: { id: string, isClosed: boolean } }) {
  const [open, setOpen] = useState(false)
  const [remark, setRemark] = useState("")
  const [loading, setLoading] = useState(false)

  if (enquiry.isClosed) return null

  const handleSave = async () => {
    setLoading(true)
    await closeEnquiry(enquiry.id, remark)
    setLoading(false)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-12 rounded-2xl border-rose-100 text-rose-600 font-bold text-[11px] uppercase tracking-widest px-6 shadow-sm hover:bg-rose-50 transition-all gap-2">
          <XOctagon className="h-4 w-4" /> Close Enquiry
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl bg-white rounded-[2rem] border-0 shadow-2xl p-10">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-xl font-black text-rose-600 flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-rose-50 flex items-center justify-center">
              <XOctagon className="h-5 w-5 text-rose-600" />
            </div>
            Close Enquiry
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Closing an enquiry permanently seals it. You must provide a remark explaining why this enquiry is being closed (e.g. "Client rejected quotation", "Delivered").
          </p>
          <Textarea 
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            className="min-h-[160px] rounded-3xl border-slate-200 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10 transition-all p-6 text-sm resize-none"
            placeholder="Enter closing remark..."
            required
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold px-6">Cancel</Button>
            <Button onClick={handleSave} disabled={loading || !remark.trim()} className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold px-8 shadow-md gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <XOctagon className="h-4 w-4" />}
              Confirm Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
