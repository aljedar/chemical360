"use client"

import React, { useState } from "react"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { SignaturePad } from "@/components/ui/signature-pad"
import { PenTool, CheckCircle2, RotateCcw } from "lucide-react"
import { toast } from "sonner"

interface SignDocumentDialogProps {
  documentType: "Invoice" | "Delivery Order"
  documentNumber: string
  currentName?: string
  currentSignature?: string
  onSign: (data: { authorizedByName: string; authorizedBySignature: string }) => Promise<{ success: boolean; error?: string }>
  onRevise: () => Promise<{ success: boolean; error?: string }>
  status: string
  revision: number
  admins?: any[]
}

export function SignDocumentDialog({ documentType, documentNumber, currentName, currentSignature, onSign, onRevise, status, revision, admins = [] }: SignDocumentDialogProps) {
  const [open, setOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const [authorizedByUserId, setAuthorizedByUserId] = useState(() => {
    if (currentName) {
      const match = admins.find((a: any) => a.name === currentName)
      if (match) return match.id
    }
    return ""
  })
  const selectedAdmin = admins.find((u: any) => u.id === authorizedByUserId)
  const authorizedName = selectedAdmin?.name || currentName || ""
  const signatureImage = authorizedByUserId ? `/signatures/${authorizedByUserId}.png` : (currentSignature || null)

  const isSigned = !!currentSignature && status === "ISSUED"

  async function handleSign() {
    if (!authorizedName || !signatureImage) {
      toast.error("Name and signature are required")
      return
    }
    
    try {
      setIsSubmitting(true)
      const res = await onSign({ authorizedByName: authorizedName, authorizedBySignature: signatureImage })
      if (res.success) {
        toast.success(`${documentType} signed successfully!`)
        setOpen(false)
      } else {
        toast.error(res.error || `Failed to sign ${documentType}`)
      }
    } catch (e: any) {
      toast.error(e.message || "An error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRevise() {
    try {
      setIsSubmitting(true)
      const res = await onRevise()
      if (res.success) {
        toast.success(`${documentType} revised successfully!`)
        setOpen(false)
        setOpen(false)
      } else {
        toast.error(res.error || `Failed to revise ${documentType}`)
      }
    } catch (e: any) {
      toast.error(e.message || "An error occurred")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isSigned ? (
          <Button variant="outline" className="gap-2 border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
            <CheckCircle2 className="h-4 w-4" /> Signed (REV{revision})
          </Button>
        ) : (
          <Button variant="outline" className="gap-2 border-[#17686F]/20 text-[#17686F] hover:bg-[#17686F]/5 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
            <PenTool className="h-4 w-4" /> Sign Document
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-xl bg-white border-0 shadow-2xl rounded-[2rem] p-0 overflow-hidden">
        <div className="bg-[#17686F] p-8 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <PenTool className="h-6 w-6" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black uppercase tracking-tight">Sign {documentType}</DialogTitle>
              <p className="text-[10px] text-white/60 font-bold uppercase tracking-widest mt-1">
                {documentNumber} • Revision {revision}
              </p>
            </div>
          </div>
          {isSigned && (
            <Button onClick={handleRevise} disabled={isSubmitting} variant="outline" size="sm" className="bg-white/10 border-white/20 hover:bg-white/20 text-white gap-2">
              <RotateCcw className="h-4 w-4" /> Revise
            </Button>
          )}
        </div>

        <div className="p-8 space-y-6">
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Authorized Signatory Name</Label>
            <Select value={authorizedByUserId} onValueChange={setAuthorizedByUserId} disabled={isSigned}>
              <SelectTrigger className="rounded-xl h-12 bg-slate-50 border border-slate-100 text-[#1D3534] font-bold text-xs focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all">
                <SelectValue placeholder="SELECT AUTHORIZED PERSON..." />
              </SelectTrigger>
              <SelectContent>
                {admins && admins.length > 0 && (
                  <SelectGroup>
                    <SelectLabel className="text-[10px] uppercase font-bold text-slate-400 tracking-widest">Management</SelectLabel>
                    {admins.map((u: any) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name || u.email}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-widest text-slate-500">Signature</Label>
            {signatureImage ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 flex justify-center h-32">
                <img src={signatureImage} alt="Signature" className="h-full object-contain mix-blend-multiply" />
              </div>
            ) : (
              <div className="border-2 border-dashed border-slate-200 rounded-2xl overflow-hidden bg-slate-50/50 h-32 flex items-center justify-center">
                <div className="text-center space-y-2 opacity-30">
                  <PenTool className="h-6 w-6 mx-auto text-[#17686F]" />
                  <p className="text-[9px] font-black uppercase tracking-widest">Select an approver</p>
                </div>
              </div>
            )}
          </div>

          {!isSigned && (
            <div className="pt-4 flex justify-end">
              <Button 
                onClick={handleSign} 
                disabled={isSubmitting || !authorizedName || !signatureImage}
                className="bg-[#17686F] hover:bg-[#125358] text-white rounded-xl h-12 px-8 font-black tracking-widest uppercase text-xs"
              >
                Sign & Issue Document
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
