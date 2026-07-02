"use client"

import React from "react"
import { buttonVariants } from "@/components/ui/button"
import { Eye } from "lucide-react"
import { cn } from "@/lib/utils"

export function PDFViewButton({ quotation }: { quotation: any }) {
  const pdfUrl = `/dashboard/quotations/${quotation.id}/pdf`

  return (
    <a
      href={pdfUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        buttonVariants({ variant: "outline" }),
        "rounded-none shadow-none border-[#17686F] text-[#17686F] hover:bg-[#17686F] hover:text-white cursor-pointer no-underline transition-all"
      )}
    >
      <Eye className="mr-2 h-4 w-4" /> View PDF
    </a>
  )
}
