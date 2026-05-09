"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Download } from "lucide-react"
import { getSupplierAuditHistory } from "@/app/actions/supplier"
import { exportSupplierAuditPDF } from "@/lib/utils/pdf-export"

interface ExportAuditButtonProps {
  supplier: any
}

export function ExportAuditButton({ supplier }: ExportAuditButtonProps) {
  const [isExporting, setIsExporting] = useState(false)

  const handleExport = async () => {
    setIsExporting(true)
    try {
      const logs = await getSupplierAuditHistory(supplier.id)
      exportSupplierAuditPDF(supplier, logs)
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Button 
      variant="outline" 
      onClick={handleExport}
      disabled={isExporting}
      className="h-10 text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F] hover:text-white hover:bg-[#17686F] border-[#17686F]/20 transition-all rounded-xl px-6 bg-white shadow-sm"
    >
      {isExporting ? (
        <div className="h-3 w-3 border-2 border-[#17686F]/30 border-t-[#17686F] rounded-full animate-spin mr-2.5" />
      ) : (
        <Download className="h-3.5 w-3.5 mr-2.5" />
      )}
      Export Audit Report
    </Button>
  )
}
