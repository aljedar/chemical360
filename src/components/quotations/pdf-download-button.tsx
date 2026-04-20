/* eslint-disable @typescript-eslint/no-explicit-any */
"use client"

import React from "react"
import { buttonVariants } from "@/components/ui/button"
import { FileDown } from "lucide-react"
import { cn } from "@/lib/utils"

export function PDFDownloadButton({ quotation }: { quotation: any, client?: any, items?: any[] }) {
  // Now simply links to the server-side PDF route
  const pdfUrl = `/dashboard/quotations/${quotation.id}/pdf`

  return (
    <a
      href={pdfUrl}
      download
      className={cn(
        buttonVariants({ variant: "outline" }),
        "rounded-none shadow-none border-primary text-primary hover:bg-primary/5 cursor-pointer no-underline"
      )}
    >
      <FileDown className="mr-2 h-4 w-4" /> Download Quotation PDF
    </a>
  )
}
