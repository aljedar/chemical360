"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Edit3, CheckCircle2, Loader2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { updateEnquiryDescription } from "@/app/actions/enquiry"

export function ModifyEnquiryButton({ enquiry }: { enquiry: { id: string, description: string | null, isClosed: boolean } }) {
  const [open, setOpen] = useState(false)
  const [desc, setDesc] = useState(enquiry.description || "")
  const [loading, setLoading] = useState(false)

  if (enquiry.isClosed) return null

  const handleSave = async () => {
    setLoading(true)
    await updateEnquiryDescription(enquiry.id, desc)
    setLoading(false)
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-12 rounded-2xl border-[#17686F]/20 text-[#17686F] font-bold text-[11px] uppercase tracking-widest px-6 shadow-sm hover:bg-[#17686F]/5 transition-all gap-2">
          <Edit3 className="h-4 w-4" /> Modify
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl bg-white rounded-[2rem] border-0 shadow-2xl p-10">
        <DialogHeader className="mb-6">
          <DialogTitle className="text-xl font-black text-[#1D3534] flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#17686F]/10 flex items-center justify-center">
              <Edit3 className="h-5 w-5 text-[#17686F]" />
            </div>
            Modify Enquiry Details
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          <p className="text-sm text-slate-500 leading-relaxed font-medium">
            Update the description and requirements. Saving this will reset the enquiry status to <span className="font-bold text-[#17686F]">NEW</span> so it can be reviewed again.
          </p>
          <Textarea 
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            className="min-h-[200px] rounded-3xl border-slate-200 focus:border-[#17686F] focus:ring-4 focus:ring-[#17686F]/10 transition-all p-6 text-sm resize-none"
            placeholder="Enter updated description..."
          />
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="ghost" onClick={() => setOpen(false)} className="rounded-xl font-bold px-6">Cancel</Button>
            <Button onClick={handleSave} disabled={loading} className="rounded-xl bg-[#17686F] hover:bg-[#07292A] text-white font-bold px-8 shadow-md gap-2">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Save & Resubmit
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
