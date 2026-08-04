"use client"

import React from "react"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportApAgingExcel, ExportOptions } from "@/lib/utils/excel-export"

interface ApAgingExportProps {
  data: any[]
  totals: any
}

export function ApAgingExportButton({ data, totals }: ApAgingExportProps) {
  const handleExport = async (options: ExportOptions) => {
    await exportApAgingExcel(data, totals, options)
  }

  return (
    <ExportReportModal
      title="AP Aging Report"
      totalRecords={data.length}
      pageSize={50}
      onExport={handleExport}
    />
  )
}
