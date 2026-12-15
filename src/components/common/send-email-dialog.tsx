"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Mail, Paperclip, Send, Loader2, User, ShieldCheck } from "lucide-react"
import { toast } from "sonner"

interface SendEmailDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  documentRef: string
  recipientName: string
  recipientEmail: string
  defaultCc: string[]
  subject: string
  bodyText: string
  onConfirm: (ccEmails: string[]) => Promise<{ success: boolean; message?: string }>
}

export function SendEmailDialog({
  open,
  onOpenChange,
  title,
  documentRef,
  recipientName,
  recipientEmail,
  defaultCc,
  subject,
  bodyText,
  onConfirm,
}: SendEmailDialogProps) {
  const [isSending, setIsSending] = React.useState(false)
  const [ccList, setCcList] = React.useState<string[]>(defaultCc)
  const [newCcInput, setNewCcInput] = React.useState("")

  React.useEffect(() => {
    setCcList(defaultCc)
  }, [defaultCc, open])

  const handleAddCc = () => {
    const trimmed = newCcInput.trim()
    if (trimmed && !ccList.includes(trimmed)) {
      setCcList([...ccList, trimmed])
      setNewCcInput("")
    }
  }

  const handleRemoveCc = (emailToRemove: string) => {
    setCcList(ccList.filter((e) => e !== emailToRemove))
  }

  const handleSend = async () => {
    if (!recipientEmail || !recipientEmail.includes("@")) {
      toast.error("Please register a valid email address for the client/supplier before sending.")
      return
    }

    setIsSending(true)
    try {
      const res = await onConfirm(ccList)
      if (res.success) {
        toast.success(`Document ${documentRef} dispatched to ${recipientEmail}`)
        onOpenChange(false)
      } else {
        toast.error(res.message || "An unexpected error occurred while sending email.")
      }
    } catch (err: any) {
      toast.error(err.message || "Communication server failure.")
    } finally {
      setIsSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl rounded-3xl p-6 sm:p-8 bg-white text-slate-900 border-0 shadow-2xl">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-2xl bg-[#17686F]/10 text-[#17686F] flex items-center justify-center">
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-black tracking-tight text-[#1D3534]">
                {title}
              </DialogTitle>
              <DialogDescription className="text-xs font-bold text-slate-400">
                Review email details, attachments, and recipients before dispatching.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4 text-xs font-medium text-slate-700">
          {/* FROM / SENDER */}
          <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-500 font-bold">
              <ShieldCheck className="h-4 w-4 text-[#17686F]" />
              <span>Sender Account:</span>
            </div>
            <span className="font-bold text-[#1D3534]">info@rockanyplus.com</span>
          </div>

          {/* TO RECIPIENT */}
          <div className="space-y-1">
            <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Primary Recipient
            </Label>
            <div className="flex items-center justify-between p-3 rounded-2xl bg-emerald-50/50 border border-emerald-100 text-emerald-900 font-bold">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-emerald-600" />
                <span>{recipientName || "Registered Contact"}</span>
              </div>
              <span className="text-xs font-black tracking-tight text-emerald-700">
                {recipientEmail || "No Email Registered"}
              </span>
            </div>
          </div>

          {/* CC RECIPIENTS */}
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              CC Recipients (Auto Configured)
            </Label>
            <div className="flex flex-wrap gap-1.5 p-3 rounded-2xl bg-slate-50 border border-slate-100 min-h-[44px] items-center">
              {ccList.map((email) => (
                <Badge
                  key={email}
                  variant="secondary"
                  className="rounded-lg bg-white border border-slate-200 text-[#17686F] font-bold text-[10px] px-2.5 py-1 flex items-center gap-1.5 shadow-sm"
                >
                  {email}
                  <button
                    type="button"
                    onClick={() => handleRemoveCc(email)}
                    className="hover:text-rose-500 transition-colors ml-0.5 text-xs"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Add extra CC email..."
                value={newCcInput}
                onChange={(e) => setNewCcInput(e.target.value)}
                className="rounded-xl text-xs font-medium h-9 border-slate-200"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    handleAddCc()
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleAddCc}
                className="rounded-xl text-xs font-bold h-9 px-4 border-slate-200 text-[#17686F]"
              >
                Add CC
              </Button>
            </div>
          </div>

          {/* SUBJECT PREVIEW */}
          <div className="space-y-1">
            <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Subject Line
            </Label>
            <Input
              readOnly
              value={subject}
              className="rounded-xl bg-slate-50 border-slate-200 font-bold text-xs text-[#1D3534]"
            />
          </div>

          {/* ATTACHMENT BADGE */}
          <div className="flex items-center gap-2 p-3 rounded-2xl bg-amber-50/60 border border-amber-200/60 text-amber-900 text-xs font-bold">
            <Paperclip className="h-4 w-4 text-amber-600 flex-shrink-0" />
            <div className="flex-1 truncate">
              <span>Attached Document: </span>
              <span className="font-black text-[#1D3534]">{documentRef}.pdf</span>
            </div>
            <Badge className="bg-amber-500 text-white font-black text-[9px] uppercase tracking-wider border-0">
              PDF Auto Generated
            </Badge>
          </div>

          {/* BODY PREVIEW */}
          <div className="space-y-1">
            <Label className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Email Message Content
            </Label>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-xs font-medium whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto custom-scrollbar">
              {bodyText}
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="ghost"
            disabled={isSending}
            onClick={() => onOpenChange(false)}
            className="rounded-xl text-xs font-bold text-slate-500"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isSending || !recipientEmail}
            onClick={handleSend}
            className="rounded-xl h-11 bg-gradient-to-r from-[#17686F] to-[#008F72] text-white font-bold text-xs px-6 shadow-lg shadow-[#17686F]/20 flex items-center gap-2 border-0"
          >
            {isSending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating PDF & Sending...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Confirm & Send Email
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
