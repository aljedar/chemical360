"use client"

import React from "react"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportTrialBalanceExcel, ExportOptions } from "@/lib/utils/excel-export"

interface TrialBalanceExportProps {
  balances: any[]
}

export function TrialBalanceExportButton({ balances }: TrialBalanceExportProps) {
  const handleExport = async (options: ExportOptions) => {
    await exportTrialBalanceExcel(balances, options)
  }

  return (
    <ExportReportModal
      title="Trial Balance Report"
      totalRecords={balances.length}
      pageSize={50}
      onExport={handleExport}
    />
  )
}
