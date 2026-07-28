"use client"

import { useState } from "react"
import { Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { deleteQuotation } from "@/app/actions/quotation"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

export function DeleteQuotationButton({ id, quotationNumber }: { id: string, quotationNumber: string }) {
  const [isDeleting, setIsDeleting] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete quotation ${quotationNumber}? This action cannot be undone.`)) {
      return
    }

    setIsDeleting(true)
    try {
      const res = await deleteQuotation(id)
      if (res.success) {
        toast.success("Quotation deleted successfully")
        router.refresh()
      } else {
        toast.error(res.message || "Failed to delete quotation")
      }
    } catch (e: any) {
      toast.error(e.message || "Failed to delete quotation")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={isDeleting}
      onClick={handleDelete}
      title="Delete Quotation"
      className="h-7 w-7 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg p-0 transition-colors"
    >
      <Trash2 className="h-3.5 w-3.5" />
    </Button>
  )
}
