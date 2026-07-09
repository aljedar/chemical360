"use client"

import { useState, useTransition } from "react"
import { CheckCircle, XCircle, ShieldCheck, Plus, Info } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { approvePurchaseOrder, handlePOUpdateAction } from "@/app/actions/procurement"
import { toast } from "sonner"

interface POApprovalActionsProps {
  poId: string
  currentStatus: string
  users?: any[]
}

export function POApprovalActions({ 
  poId, 
  currentStatus,
  users = []
}: POApprovalActionsProps) {
  const [isPending, startTransition] = useTransition()
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
  const [authorizedName, setAuthorizedName] = useState("")
  const [signatureImage, setSignatureImage] = useState<string | null>(null)
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState("")

  const handleAction = (action: () => Promise<unknown>, successMsg: string) => {
    startTransition(async () => {
      try {
        const result = await action() as { success: boolean, message?: string }
        if (result.success) {
          toast.success(successMsg)
        } else {
          toast.error(result.message || "Action failed")
        }
      } catch (error: unknown) {
        toast.error((error as Error).message || "Something went wrong")
      }
    })
  }

  const handleApprove = () => {
    if (!authorizedName) {
      toast.error("Authorized person name is required")
      return
    }
    if (!signatureImage) {
      toast.error("Signature image is required for approval")
      return
    }
    handleAction(() => approvePurchaseOrder(poId, authorizedName, signatureImage), "Purchase Order approved")
    setIsApproveDialogOpen(false)
  }

  const handleReject = () => {
    if (!rejectReason) {
      toast.error("Please provide a reason for rejection")
      return
    }
    handleAction(() => handlePOUpdateAction(poId, "REJECTED", rejectReason), "Purchase Order rejected")
    setIsRejectDialogOpen(false)
  }

  if (currentStatus !== "SENT_FOR_APPROVAL") return null

  return (
    <div className="flex flex-col gap-4">
      <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
        <DialogTrigger asChild>
          <Button 
            className="w-full h-16 bg-emerald-500 text-white font-black uppercase text-[10px] tracking-[0.3em] shadow-xl shadow-emerald-500/20 border-0 hover:scale-[1.02] active:scale-[0.98] transition-all flex items-center gap-4"
          >
            <CheckCircle className="h-5 w-5" /> Approve Order
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[540px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
          <div className="p-10">
            <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
               <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Management Authorization</DialogTitle>
               <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Final Approval Protocol // Procurement Audit</p>
            </DialogHeader>
            
            <div className="space-y-8">
               <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized Manager Name</Label>
                  <Input 
                   placeholder="ENTER FULL LEGAL NAME..."
                   value={authorizedName}
                   onChange={(e) => setAuthorizedName(e.target.value)}
                   list="users-list-approver"
                   className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all"
                  />
                  <datalist id="users-list-approver">
                    {users.map((u: any) => {
                      const fullName = u.name
                      return fullName ? <option key={u.id} value={fullName} /> : null
                    })}
                  </datalist>
               </div>

               <div className="space-y-4">
                 <div className="flex items-center justify-between ml-1">
                   <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Digital Signature</Label>
                   <div className="relative">
                     <input 
                       type="file" 
                       className="hidden" 
                       id="mgmt-sig" 
                       accept="image/*"
                       onChange={(e) => {
                         const file = e.target.files?.[0];
                         if (file) {
                           const reader = new FileReader();
                           reader.onloadend = () => {
                             setSignatureImage(reader.result as string);
                           };
                           reader.readAsDataURL(file);
                         }
                       }}
                     />
                     <label htmlFor="mgmt-sig" className="text-[10px] font-black text-[#17686F] uppercase tracking-widest cursor-pointer hover:underline">
                       {signatureImage ? "Change" : "Upload Registry File"}
                     </label>
                   </div>
                 </div>
                 <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden transition-all hover:bg-slate-50">
                   {signatureImage ? (
                     /* eslint-disable-next-line @next/next/no-img-element */
                     <img src={signatureImage} alt="Preview" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                   ) : (
                     <div className="text-center space-y-2 opacity-30">
                       <Plus className="h-6 w-6 mx-auto text-[#17686F]" />
                       <p className="text-[9px] font-black uppercase tracking-widest">Connect Signature Node</p>
                     </div>
                   )}
                 </div>
               </div>

               <div className="flex flex-col gap-3 pt-4">
                 <Button 
                   onClick={handleApprove} 
                   disabled={isPending || !authorizedName || !signatureImage} 
                   className="w-full rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-[#17686F]/30 transition-all border-0"
                 >
                   {isPending ? "Syncing protocol..." : "Authorize & Set Approved"}
                 </Button>
                 <Button variant="ghost" onClick={() => setIsApproveDialogOpen(false)} className="h-10 font-bold text-[10px] uppercase tracking-widest text-slate-300 hover:text-slate-500 hover:bg-transparent transition-all">
                   Discard Authorization
                 </Button>
               </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isRejectDialogOpen} onOpenChange={setIsRejectDialogOpen}>
        <DialogTrigger asChild>
          <Button 
            disabled={isPending}
            variant="ghost" 
            className="w-full h-12 rounded-xl text-[10px] font-black uppercase tracking-widest text-rose-500 hover:bg-rose-50 transition-all border-0 flex items-center gap-2 justify-center"
          >
            <XCircle className="h-4 w-4" /> Reject Acquisition
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[425px] rounded-3xl border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
          <div className="p-8 space-y-6">
             <DialogHeader>
                <DialogTitle className="text-2xl font-extrabold text-rose-600 tracking-tight">Reject Acquisition</DialogTitle>
                <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest mt-1">Please provide attribution</p>
             </DialogHeader>
             <div className="space-y-4">
               <div className="space-y-2">
                 <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Rejection Reason</Label>
                 <Textarea 
                   placeholder="ENTER REASON FOR REJECTION..."
                   value={rejectReason}
                   onChange={(e) => setRejectReason(e.target.value)}
                   className="rounded-xl min-h-[100px] resize-none border-slate-100 text-sm font-bold focus:ring-rose-500/10 focus:border-rose-500/30"
                 />
               </div>
               <div className="flex gap-3 pt-2">
                 <Button 
                   onClick={() => setIsRejectDialogOpen(false)} 
                   variant="ghost"
                   className="flex-1 rounded-xl h-12 font-black text-[10px] uppercase tracking-widest text-slate-400 hover:bg-slate-50"
                 >
                   Cancel
                 </Button>
                 <Button 
                   onClick={handleReject} 
                   disabled={isPending || !rejectReason} 
                   className="flex-1 rounded-xl h-12 bg-rose-500 hover:bg-rose-600 text-white font-black uppercase text-[10px] tracking-widest border-0"
                 >
                   {isPending ? "Syncing..." : "Confirm Rejection"}
                 </Button>
               </div>
             </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
