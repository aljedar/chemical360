"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { FileDown, Loader2, Eye } from "lucide-react"
import { exportGRNPDF, exportMINPDF } from "@/lib/utils/pdf-export"
import { cn } from "@/lib/utils"

interface ReportDownloadButtonProps {
  type: "GRN" | "MIN"
  data: any
}

export function ReportDownloadButton({ type, data }: ReportDownloadButtonProps) {
  const [isProcessing, setIsProcessing] = React.useState(false)

  const handleAction = async (action: 'download' | 'view') => {
    setIsProcessing(true)
    try {
      if (type === "GRN") {
        exportGRNPDF(data, action)
      } else {
        exportMINPDF(data, action)
      }
    } catch (error) {
      console.error(`PDF ${action} failed:`, error)
    } finally {
      setIsProcessing(false)
    }
  }

  const themeColor = type === "GRN" ? "text-[#17686F] hover:bg-[#17686F]/5" : "text-rose-600 hover:bg-rose-50"

  return (
    <div className="flex items-center gap-1">
      {/* VIEW BUTTON */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => handleAction('view')}
        disabled={isProcessing}
        title="View Report"
        className={cn("h-8 w-8 rounded-lg text-slate-300 transition-colors", themeColor.split(' ')[0] === 'text-slate-300' ? '' : `hover:${themeColor.split(' ')[0]}`)}
      >
        <Eye className="h-4 w-4" />
      </Button>

      {/* DOWNLOAD BUTTON */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => handleAction('download')}
        disabled={isProcessing}
        title="Download PDF"
        className={cn("h-8 w-8 rounded-lg text-slate-300 transition-colors", themeColor.split(' ')[0] === 'text-slate-300' ? '' : `hover:${themeColor.split(' ')[0]}`)}
      >
        {isProcessing ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <FileDown className="h-4 w-4" />
        )}
      </Button>
    </div>
  )
}
