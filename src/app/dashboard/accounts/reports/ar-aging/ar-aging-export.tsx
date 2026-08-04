"use client"

import React from "react"
import { ExportReportModal } from "@/components/reports/export-report-modal"
import { exportArAgingExcel, ExportOptions } from "@/lib/utils/excel-export"

interface ArAgingExportProps {
  details: any[]
  summary: any
}

export function ArAgingExportButton({ details, summary }: ArAgingExportProps) {
  const handleExport = async (options: ExportOptions) => {
    // Map details array to export format
    const agingRows = details.map((item) => ({
      name: `${item.clientName} (${item.invoiceNumber})`,
      total: item.balance,
      current: item.bucket === "Current (0-30)" ? item.balance : 0,
      days_1_30: item.bucket === "Current (0-30)" ? item.balance : 0,
      days_31_60: item.bucket === "Overdue 31-60" ? item.balance : 0,
      days_61_90: item.bucket === "Overdue 61-90" ? item.balance : 0,
      days_90_plus: item.bucket === "Overdue 90+" ? item.balance : 0,
    }))

    await exportArAgingExcel(agingRows, summary, options)
  }

  return (
    <ExportReportModal
      title="AR Aging Report"
      totalRecords={details.length}
      pageSize={50}
      onExport={handleExport}
    />
  )
}
