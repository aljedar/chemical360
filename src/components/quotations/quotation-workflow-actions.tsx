"use client"

import { useState, useTransition } from "react"
import { CheckCircle, XCircle, Send, Edit, Clock, Mail, Plus, Info } from "lucide-react"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { 
  submitQuotationForApproval, 
  approveQuotation, 
  rejectQuotation, 
  sendQuotationToClient,
  signQuotationRevision,
  updateQuotationClientResponse
} from "@/app/actions/quotation"
import { toast } from "sonner"
import Link from "next/link"

interface QuotationWorkflowActionsProps {
  quotationId: string
  currentStatus: string
  finalStatus: string
  clientResponseStatus: string | null
  enquiryId: string
  version: number
  isAdmin?: boolean
  admins?: { id: string; name: string | null; email: string | null }[]
  employees?: any[]
}

export function QuotationWorkflowActions({ 
  quotationId, 
  currentStatus, 
  finalStatus,
  clientResponseStatus,
  enquiryId, 
  version,
  isAdmin,
  admins = [],
  employees = []
}: QuotationWorkflowActionsProps) {
  const [isPending, startTransition] = useTransition()
  const [rejectReason, setRejectReason] = useState("")
  const [isRejectDialogOpen, setIsRejectDialogOpen] = useState(false)
  const [isApproveDialogOpen, setIsApproveDialogOpen] = useState(false)
  const [approveComments, setApproveComments] = useState("")
  const [authorizedName, setAuthorizedName] = useState("")
  const [preparedByName, setPreparedByName] = useState("")
  const [signatureImage, setSignatureImage] = useState<string | null>(null)
  const [isClientResponseDialogOpen, setIsClientResponseDialogOpen] = useState(false)
  const [clientResponse, setClientResponse] = useState<"APPROVED" | "REJECTED">("APPROVED")
  const [clientPoNumber, setClientPoNumber] = useState("")

  const handleAction = (action: () => Promise<unknown>, successMsg: string) => {
    startTransition(async () => {
      try {
        const result = await action() as { success: boolean }
        if (result.success) {
          toast.success(successMsg)
        } else {
          toast.error("Action failed")
        }
      } catch (error: unknown) {
        toast.error((error as Error).message || "Something went wrong")
      }
    })
  }

  const handleSendForApproval = () => {
    handleAction(() => submitQuotationForApproval(quotationId), "Sent for approval")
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
    handleAction(() => approveQuotation(quotationId, approveComments, authorizedName, signatureImage), "Quotation approved")
    setIsApproveDialogOpen(false)
  }

  const handleReject = () => {
    if (!rejectReason) {
      toast.error("Please provide a reason for rejection")
      return
    }
    handleAction(() => rejectQuotation(quotationId, rejectReason), "Quotation rejected")
    setIsRejectDialogOpen(false)
  }

  const handleClientResponse = () => {
    if (clientResponse === "APPROVED" && !clientPoNumber) {
      toast.error("Purchase Order number is required for approval")
      return
    }
    handleAction(() => updateQuotationClientResponse(quotationId, clientResponse, clientPoNumber), `Client Response Updated to ${clientResponse}`)
    setIsClientResponseDialogOpen(false)
  }

  const handleSendToClient = () => {
    handleAction(() => sendQuotationToClient(quotationId), "Quotation sent to client")
  }

  return (
    <div className="space-y-4">
      {/* Draft Stage */}
      {(currentStatus === "DRAFT" || currentStatus === "REJECTED") && (
        <div className="flex flex-col gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button 
                disabled={isPending}
                className="w-full h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-[10px] tracking-[0.2em] rounded-2xl shadow-xl shadow-[#17686F]/30 border-0"
              >
                <Clock className="h-4 w-4 mr-2" />
                Send for Approval
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
              <div className="p-10">
                <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
                  <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Submit Quotation</DialogTitle>
                  <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Sign to send for approval</p>
                </DialogHeader>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>
                    <Select value={preparedByName} onValueChange={setPreparedByName}>
                      <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                        <SelectValue placeholder="SELECT SIGNEE..." />
                      </SelectTrigger>
                      <SelectContent>
                        {admins && admins.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                            {admins.map(admin => (
                              <SelectItem key={admin.id} value={admin.name || admin.email || admin.id}>
                                {admin.name || admin.email}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                        {employees && employees.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mt-2 border-t pt-2">HR Employees</SelectLabel>
                            {employees.map(employee => (
                              <SelectItem key={employee.id} value={employee.name}>
                                {employee.name} {employee.department ? `(${employee.department})` : ""}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Your Signature</Label>
                    <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                       <input 
                         type="file" 
                         className="absolute inset-0 opacity-0 cursor-pointer" 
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
                       {signatureImage ? (
                         <img src={signatureImage} alt="Signature" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                       ) : (
                         <div className="text-center space-y-2 opacity-30">
                           <Plus className="h-6 w-6 mx-auto text-[#17686F]" />
                           <p className="text-[9px] font-black uppercase tracking-widest">Upload Signature</p>
                         </div>
                       )}
                    </div>
                  </div>

                  <Button 
                    onClick={() => {
                      if (!preparedByName) {
                        toast.error("Prepared By name is required")
                        return
                      }
                      if (!signatureImage) {
                        toast.error("Signature image is required for submission")
                        return
                      }
                      handleAction(() => submitQuotationForApproval(quotationId, signatureImage, preparedByName), "Sent for approval")
                    }} 
                    disabled={isPending || !signatureImage || !preparedByName}
                    className="w-full h-14 bg-[#1D3534] hover:bg-[#17686F] text-white rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-[#1D3534]/20 text-[10px]"
                  >
                    {isPending ? "Submitting..." : "Sign & Submit"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
          
          <Link href={`/dashboard/quotations/new?enquiryId=${enquiryId}&version=${version + 1}&baseQuotationId=${quotationId}`} className="w-full">
            <Button 
              variant="outline"
              className="w-full h-14 bg-white text-[#1D3534] border border-slate-100 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3"
            >
              <Edit className="h-4 w-4" />
              Modify & Revise
            </Button>
          </Link>
        </div>
      )}

      {/* Pending Revision Stage */}
      {currentStatus === "PENDING" && (
        <div className="flex flex-col gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button 
                className="w-full h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white font-black uppercase text-[10px] tracking-[0.2em] rounded-2xl shadow-xl shadow-[#17686F]/30 border-0"
              >
                <Edit className="h-4 w-4 mr-2" />
                Sign Revision
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
              <div className="p-10">
                <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
                  <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Sign Revision</DialogTitle>
                  <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Verify & Send for Approval</p>
                </DialogHeader>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Prepared By (Signee Name)</Label>
                    <Select value={preparedByName} onValueChange={setPreparedByName}>
                      <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                        <SelectValue placeholder="SELECT SIGNEE..." />
                      </SelectTrigger>
                      <SelectContent>
                        {admins && admins.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                            {admins.map(admin => (
                              <SelectItem key={admin.id} value={admin.name || admin.email || admin.id}>
                                {admin.name || admin.email}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                        {employees && employees.length > 0 && (
                          <SelectGroup>
                            <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mt-2 border-t pt-2">HR Employees</SelectLabel>
                            {employees.map(employee => (
                              <SelectItem key={employee.id} value={employee.name}>
                                {employee.name} {employee.department ? `(${employee.department})` : ""}
                              </SelectItem>
                            ))}
                          </SelectGroup>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Your Signature</Label>
                    <div className="h-32 w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative">
                       <input 
                         type="file" 
                         className="absolute inset-0 opacity-0 cursor-pointer" 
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
                       {signatureImage ? (
                         <img src={signatureImage} alt="Signature" className="h-[90%] w-auto object-contain mix-blend-multiply" />
                       ) : (
                         <div className="text-center space-y-2 opacity-30">
                           <Plus className="h-6 w-6 mx-auto text-[#17686F]" />
                           <p className="text-[9px] font-black uppercase tracking-widest">Upload Signature</p>
                         </div>
                       )}
                    </div>
                  </div>

                  <Button 
                    onClick={() => {
                      if (!preparedByName) {
                        toast.error("Prepared By name is required")
                        return
                      }
                      handleAction(() => signQuotationRevision(quotationId, signatureImage!, preparedByName), "Revision Signed & Sent")
                    }} 
                    disabled={isPending || !signatureImage || !preparedByName} 
                    className="w-full rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl"
                  >
                    {isPending ? "Syncing..." : "Sign & Send"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      )}

      {/* Approval Stage - For Admins/Management */}
      {(currentStatus === "AWAITING_APPROVAL" || currentStatus === "SENT_FOR_APPROVAL") && (
        <div className="flex flex-col gap-3">
          {isAdmin ? (
            <>
              <Dialog open={isApproveDialogOpen} onOpenChange={setIsApproveDialogOpen}>
                <DialogTrigger asChild>
                  <Button 
                    className="w-full h-14 bg-emerald-600 hover:bg-emerald-700 text-white font-black uppercase text-[10px] tracking-[0.2em] rounded-2xl shadow-xl shadow-emerald-600/20 border-0"
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve Quotation
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[540px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
                  <div className="p-10">
                    <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
                       <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Final Authorization</DialogTitle>
                       <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Sign-off Protocol for Strategic Approval</p>
                    </DialogHeader>
                    
                    <div className="space-y-8">
                       <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Authorized Person Name</Label>
                           <Select value={authorizedName} onValueChange={setAuthorizedName}>
                             <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                               <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
                             </SelectTrigger>
                             <SelectContent>
                               {admins && admins.length > 0 && (
                                 <SelectGroup>
                                   <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                                   {admins.map(admin => (
                                     <SelectItem key={admin.id} value={admin.name || admin.email || admin.id}>
                                       {admin.name || admin.email}
                                     </SelectItem>
                                   ))}
                                 </SelectGroup>
                               )}
                               {employees && employees.length > 0 && (
                                 <SelectGroup>
                                   <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest mt-2 border-t pt-2">HR Employees</SelectLabel>
                                   {employees.map(employee => (
                                     <SelectItem key={employee.id} value={employee.name}>
                                       {employee.name} {employee.department ? `(${employee.department})` : ""}
                                     </SelectItem>
                                   ))}
                                 </SelectGroup>
                               )}
                             </SelectContent>
                           </Select>
                       </div>

                       <div className="space-y-4">
                         <div className="flex items-center justify-between ml-1">
                           <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Digital Signature</Label>
                           <div className="relative">
                             <input 
                               type="file" 
                               className="hidden" 
                               id="audit-sig" 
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
                             <label htmlFor="audit-sig" className="text-[10px] font-black text-[#17686F] uppercase tracking-widest cursor-pointer hover:underline">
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

                       <div className="space-y-2">
                          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Verification Notes (Optional)</Label>
                          <Textarea 
                            placeholder="STRATEGIC NOTES..."
                            value={approveComments}
                            onChange={(e) => setApproveComments(e.target.value)}
                            className="rounded-xl min-h-[100px] bg-white border border-slate-100 font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all resize-none"
                          />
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
                    variant="outline"
                    className="w-full h-14 bg-white text-rose-600 border border-rose-100 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-sm hover:shadow-md hover:border-rose-200 transition-all"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject & Send Back
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[480px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
                  <div className="p-10">
                    <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
                      <DialogTitle className="text-2xl font-extrabold text-rose-600 tracking-tight">Reject Quotation</DialogTitle>
                      <p className="text-[10px] text-rose-400 uppercase font-bold tracking-[0.2em] mt-2">Strategic Feedback Node // Internal Audit</p>
                    </DialogHeader>
                    
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Rejection Reason</Label>
                        <Textarea 
                          placeholder="e.g. Unit price for Item A is too low. Should be at least AED 500."
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          required
                          className="rounded-xl min-h-[120px] bg-white border border-slate-100 font-bold text-xs focus:ring-rose-500/10 focus:border-rose-500/30 transition-all resize-none p-4"
                        />
                        <p className="text-[9px] text-rose-400/60 font-medium ml-1 flex items-center gap-1.5">
                          <Info className="h-2.5 w-2.5" /> This feedback will be visible to the preparing user.
                        </p>
                      </div>

                      <div className="flex flex-col gap-3 pt-4">
                        <Button 
                          onClick={handleReject} 
                          disabled={isPending || !rejectReason} 
                          className="w-full rounded-2xl h-14 bg-rose-600 hover:bg-rose-700 text-white font-bold uppercase text-[12px] tracking-widest shadow-xl shadow-rose-600/20 transition-all border-0"
                        >
                          {isPending ? "Syncing rejection..." : "Confirm Rejection"}
                        </Button>
                        <Button 
                          variant="ghost" 
                          onClick={() => setIsRejectDialogOpen(false)} 
                          className="h-10 font-bold text-[10px] uppercase tracking-widest text-slate-300 hover:text-slate-500 hover:bg-transparent transition-all"
                        >
                          Cancel Protocol
                        </Button>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </>
          ) : (
            <div className="p-6 bg-amber-50 rounded-2xl border border-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-[0.2em] text-center">
              <Clock className="h-5 w-5 mx-auto mb-3 opacity-50" />
              Awaiting Management Approval
            </div>
          )}
        </div>
      )}

      {/* Send to Client Stage */}
      {currentStatus === "APPROVED" && finalStatus !== "SENT" && (
        <div className="flex flex-col gap-3">
          <Button 
            onClick={handleSendToClient}
            disabled={isPending}
            className="w-full h-14 bg-[#1D3534] hover:bg-[#2A4B4A] text-white font-black uppercase text-[10px] tracking-[0.2em] rounded-2xl shadow-xl shadow-[#1D3534]/30 border-0"
          >
            <Mail className="h-4 w-4 mr-2" />
            Send to Client
          </Button>
          
          <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-[0.2em] text-center">
             Verification Complete · Ready for Transmission
          </div>
        </div>
      )}

      {/* Sent Stage */}
      {currentStatus === "APPROVED" && finalStatus === "SENT" && (
        <div className="flex flex-col gap-3">
          <div className="p-8 bg-blue-50 rounded-2xl border border-blue-100 text-blue-700 text-[11px] font-black uppercase tracking-[0.3em] flex flex-col items-center justify-center gap-4">
            <Send className="h-6 w-6" />
            Protocol Successfully Transmitted
          </div>

          {clientResponseStatus !== "APPROVED" && (
            <Dialog open={isClientResponseDialogOpen} onOpenChange={setIsClientResponseDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  className="w-full h-14 bg-[#1D3534] hover:bg-[#2A4B4A] text-white font-black uppercase text-[10px] tracking-[0.2em] rounded-2xl shadow-xl shadow-[#1D3534]/30 border-0"
                >
                  Update Client Response
                </Button>
              </DialogTrigger>
            <DialogContent className="sm:max-w-[400px] rounded-[2.5rem] border-0 bg-white p-0 shadow-2xl overflow-hidden font-sans">
              <div className="p-10">
                <DialogHeader className="pb-6 border-b border-slate-50 mb-8 text-left">
                  <DialogTitle className="text-2xl font-extrabold text-[#1D3534] tracking-tight">Client Response</DialogTitle>
                  <p className="text-[10px] text-[#17686F] uppercase font-bold tracking-[0.2em] mt-2">Update Quotation Status</p>
                </DialogHeader>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Response</Label>
                    <Select value={clientResponse} onValueChange={(val: "APPROVED" | "REJECTED") => setClientResponse(val)}>
                      <SelectTrigger className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="APPROVED">APPROVED</SelectItem>
                        <SelectItem value="REJECTED">REJECTED</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {clientResponse === "APPROVED" && (
                    <div className="space-y-2">
                      <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Client PO Number <span className="text-rose-500">*</span></Label>
                      <Input 
                        placeholder="Enter PO Number"
                        value={clientPoNumber}
                        onChange={(e) => setClientPoNumber(e.target.value)}
                        className="rounded-xl h-14 bg-white border border-slate-100 text-[#1D3534] font-bold text-xs"
                      />
                    </div>
                  )}

                  <Button 
                    onClick={handleClientResponse}
                    disabled={isPending || (clientResponse === "APPROVED" && !clientPoNumber)}
                    className="w-full rounded-2xl h-14 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-bold uppercase text-[12px] tracking-widest shadow-xl"
                  >
                    {isPending ? "Syncing..." : "Update Status"}
                  </Button>
                </div>
              </div>
            </DialogContent>
            </Dialog>
          )}

          <Link href={`/dashboard/quotations/new?enquiryId=${enquiryId}&version=${version + 1}&baseQuotationId=${quotationId}`} className="w-full">
            <Button 
                variant="outline"
                className="w-full h-14 bg-white text-slate-500 border border-slate-100 rounded-2xl font-black uppercase text-[10px] tracking-[0.2em] shadow-sm hover:shadow-md transition-all flex items-center justify-center gap-3"
              >
                <Plus className="h-4 w-4" />
                Issue New Revision
            </Button>
          </Link>
        </div>
      )}
    </div>
  )
}

