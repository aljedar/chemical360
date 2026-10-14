"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { ReceiptVoucherView, ReceiptVoucherData } from "./receipt-voucher-view"
import { Receipt, Eye, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getPaymentReceiptById } from "@/app/actions/payments"

interface ReceiptVoucherDialogProps {
  receipt?: ReceiptVoucherData | null
  receiptId?: string
  trigger?: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export function ReceiptVoucherDialog({
  receipt: initialReceipt,
  receiptId,
  trigger,
  open: controlledOpen,
  onOpenChange: setControlledOpen,
}: ReceiptVoucherDialogProps) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const isControlled = controlledOpen !== undefined
  const isOpen = isControlled ? controlledOpen : internalOpen
  const setIsOpen = isControlled ? setControlledOpen! : setInternalOpen

  const [receipt, setReceipt] = React.useState<ReceiptVoucherData | null>(initialReceipt || null)
  const [loading, setLoading] = React.useState(false)

  React.useEffect(() => {
    if (initialReceipt) {
      setReceipt(initialReceipt)
    }
  }, [initialReceipt])

  React.useEffect(() => {
    if (isOpen && receiptId && !receipt) {
      setLoading(true)
      getPaymentReceiptById(receiptId)
        .then((data) => {
          if (data) setReceipt(data as any)
        })
        .finally(() => setLoading(false))
    }
  }, [isOpen, receiptId, receipt])

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 px-2.5 text-xs font-bold text-[#17686F] hover:bg-[#17686F]/10 gap-1.5 rounded-lg"
          >
            <Eye className="h-3.5 w-3.5" />
            Voucher
          </Button>
        </DialogTrigger>
      )}

      <DialogContent className="max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto p-0 bg-slate-100/90 backdrop-blur-xl border-0 rounded-[2rem] shadow-2xl">
        <div className="p-4 sm:p-6 print:p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Receipt Voucher Details</DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="h-96 flex flex-col items-center justify-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-[#17686F]" />
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                Loading Official Voucher...
              </p>
            </div>
          ) : receipt ? (
            <ReceiptVoucherView receipt={receipt} />
          ) : (
            <div className="h-64 flex flex-col items-center justify-center gap-2">
              <Receipt className="h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-500">
                Receipt voucher could not be loaded.
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
