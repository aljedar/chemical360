"use client"

import { useState, useTransition } from "react"
import { ArrowRight, Clock } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
import { sendPOForApproval } from "@/app/actions/procurement"
import { SignatureSelector } from "@/components/signatures/signature-selector"
import { toast } from "sonner"

interface POSendApprovalActionProps {
  poId: string
  users?: any[]
}

export function POSendApprovalAction({ poId, users = [] }: POSendApprovalActionProps) {
  const [isPending, startTransition] = useTransition()
  const [isOpen, setIsOpen] = useState(false)
  const [preparedByUserId, setPreparedByUserId] = useState("")
  const [signatureImage, setSignatureImage] = useState<string | null>(null)

  const handleSend = () => {
    if (!preparedByUserId || !signatureImage) {
      toast.error("Signature is required to send for approval")
      return
    }

    startTransition(async () => {
      const res = await sendPOForApproval(poId, preparedByUserId, signatureImage)
      if (res?.success) {
        toast.success("Purchase Order sent for approval")
        setIsOpen(false)
      } else {
        toast.error(res?.message || "Failed to send for approval")
      }
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full rounded-2xl h-16 bg-[#17686F] text-white font-black uppercase text-[10px] tracking-[0.3em] shadow-xl shadow-[#17686F]/20 border-0 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-4">
          <ArrowRight className="h-5 w-5" /> Send for Approval
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
        <div className="p-10">
          <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
            <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Submit Purchase Order</DialogTitle>
            <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Sign to send for approval</p>
          </DialogHeader>
          
          <div className="space-y-6">
            <div className="space-y-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>
              <SignatureSelector 
                value={preparedByUserId} 
                onChange={setPreparedByUserId} 
                onSignatureChange={(val) => setSignatureImage(val || "")}
                className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                placeholder="SELECT SIGNEE..."
                label="Prepared By"
                previewLabel="Signature Preview"
                largePreview={true}
              />
            </div>

            <Button 
              onClick={handleSend}
              disabled={isPending || !preparedByUserId || !signatureImage} 
              className="w-full rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0"
            >
              {isPending ? "Processing..." : "Verify & Send for Approval"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
