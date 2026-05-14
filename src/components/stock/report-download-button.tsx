"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { FileDown, Loader2 } from "lucide-react"
import { exportGRNPDF, exportMINPDF } from "@/lib/utils/pdf-export"

interface ReportDownloadButtonProps {
  type: "GRN" | "MIN"
  data: any
}

export function ReportDownloadButton({ type, data }: ReportDownloadButtonProps) {
  const [isDownloading, setIsDownloading] = React.useState(false)

  const handleDownload = async () => {
    setIsDownloading(true)
    try {
      if (type === "GRN") {
        exportGRNPDF(data)
      } else {
        exportMINPDF(data)
      }
    } catch (error) {
      console.error("PDF Download failed:", error)
    } finally {
      setIsDownloading(false)
    }
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleDownload}
      disabled={isDownloading}
      className="h-8 w-8 rounded-lg text-slate-300 hover:text-[#17686F] hover:bg-[#17686F]/5"
    >
      {isDownloading ? (
        <Loader2 className="h-4 w-4 animate-spin text-[#17686F]" />
      ) : (
        <FileDown className="h-4 w-4" />
      )}
    </Button>
  )
}
