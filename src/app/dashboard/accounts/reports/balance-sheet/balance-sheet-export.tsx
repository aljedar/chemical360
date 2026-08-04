"use client"

import React from "react"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportBalanceSheetExcel, ExportOptions } from "@/lib/utils/excel-export"

interface BalanceSheetExportProps {
  bsData: any
}

export function BalanceSheetExportButton({ bsData }: BalanceSheetExportProps) {
  const totalRecords =
    (bsData.assets?.length || 0) +
    (bsData.liabilities?.length || 0) +
    (bsData.equities?.length || 0)

  const handleExport = async (options: ExportOptions) => {
    await exportBalanceSheetExcel(bsData, options)
  }

  return (
    <ExportReportModal
      title="Balance Sheet Report"
      totalRecords={totalRecords}
      pageSize={50}
      onExport={handleExport}
    />
  )
}
