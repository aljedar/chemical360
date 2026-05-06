"use client"

import * as React from "react"
import { Trash2, AlertCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { deletePurchaseOrderRaw } from "@/app/actions/procurement"

interface DeletePODialogProps {
  poId: string
  onConfirm?: () => void
}

export function DeletePODialog({
  poId,
  onConfirm,
}: DeletePODialogProps) {
  const [open, setOpen] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  const handleConfirm = async () => {
    setIsDeleting(true)
    try {
      await deletePurchaseOrderRaw(poId)
      setOpen(false)
      onConfirm?.()
    } catch (error) {
      console.error(error)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-8 w-8 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors rounded-lg"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-[400px] bg-white rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0">
        <div className="bg-rose-50 p-8 flex flex-col items-center text-center gap-4">
          <div className="h-16 w-16 rounded-2xl bg-white shadow-xl shadow-rose-200/50 flex items-center justify-center text-rose-500">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div>
            <DialogTitle className="text-xl font-black text-slate-900 tracking-tight">Delete PO?</DialogTitle>
            <DialogDescription className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">
              This action cannot be undone
            </DialogDescription>
          </div>
        </div>

        <div className="p-8 space-y-6">
          <p className="text-sm font-medium text-slate-600 text-center leading-relaxed">
            Are you sure you want to permanently remove <span className="font-black text-slate-900">"PO-{poId.slice(0, 8).toUpperCase()}"</span>? This will affect strategic material sourcing history.
          </p>

          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              onClick={() => setOpen(false)}
              className="flex-1 h-12 rounded-xl font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={isDeleting}
              className="flex-1 h-12 rounded-xl font-black shadow-lg shadow-rose-200"
            >
              {isDeleting ? "Deleting..." : "Confirm Delete"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
