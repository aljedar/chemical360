"use client"

import * as React from "react"
import { useRouter, useSearchParams, usePathname } from "next/navigation"
import { Calendar as CalendarIcon, Download, FileSpreadsheet, Printer, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { format } from "date-fns"
import { cn } from "@/lib/utils"

interface ReportToolbarProps {
  reportType: "as-of-date" | "date-range"
  pdfEndpoint: string
  onExportExcel?: () => void
}

export function ReportToolbar({ reportType, pdfEndpoint, onExportExcel }: ReportToolbarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const asOfParam = searchParams.get("asOfDate")
  const startParam = searchParams.get("startDate")
  const endParam = searchParams.get("endDate")

  const [asOfDate, setAsOfDate] = React.useState<Date | undefined>(
    asOfParam ? new Date(asOfParam) : undefined
  )
  const [startDate, setStartDate] = React.useState<Date | undefined>(
    startParam ? new Date(startParam) : undefined
  )
  const [endDate, setEndDate] = React.useState<Date | undefined>(
    endParam ? new Date(endParam) : undefined
  )

  const applyAsOfFilter = (date?: Date) => {
    setAsOfDate(date)
    const params = new URLSearchParams(searchParams.toString())
    if (date) {
      params.set("asOfDate", format(date, "yyyy-MM-dd"))
    } else {
      params.delete("asOfDate")
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  const applyRangeFilter = (start?: Date, end?: Date) => {
    setStartDate(start)
    setEndDate(end)
    const params = new URLSearchParams(searchParams.toString())
    if (start) {
      params.set("startDate", format(start, "yyyy-MM-dd"))
    } else {
      params.delete("startDate")
    }
    if (end) {
      params.set("endDate", format(end, "yyyy-MM-dd"))
    } else {
      params.delete("endDate")
    }
    router.push(`${pathname}?${params.toString()}`)
  }

  const handleReset = () => {
    setAsOfDate(undefined)
    setStartDate(undefined)
    setEndDate(undefined)
    router.push(pathname)
  }

  const handleDownloadPDF = () => {
    const url = new URL(pdfEndpoint, window.location.origin)
    if (asOfDate) url.searchParams.set("asOfDate", format(asOfDate, "yyyy-MM-dd"))
    if (startDate) url.searchParams.set("startDate", format(startDate, "yyyy-MM-dd"))
    if (endDate) url.searchParams.set("endDate", format(endDate, "yyyy-MM-dd"))
    window.open(url.toString(), "_blank")
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Date Pickers */}
      {reportType === "as-of-date" ? (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "h-10 justify-start text-left font-medium bg-white shadow-sm border-slate-200 text-xs px-3.5 hover:bg-slate-50",
                !asOfDate && "text-slate-500"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4 text-[#17686F]" />
              {asOfDate ? `As of: ${format(asOfDate, "dd/MM/yyyy")}` : "As of Date (Today)"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={asOfDate}
              onSelect={(d) => applyAsOfFilter(d)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
      ) : (
        <div className="flex items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "h-10 justify-start text-left font-medium bg-white shadow-sm border-slate-200 text-xs px-3 hover:bg-slate-50",
                  !startDate && "text-slate-500"
                )}
              >
                <CalendarIcon className="mr-2 h-3.5 w-3.5 text-[#17686F]" />
                {startDate ? format(startDate, "dd/MM/yyyy") : "Start Date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={(d) => applyRangeFilter(d, endDate)}
                initialFocus
              />
            </PopoverContent>
          </Popover>

          <span className="text-slate-400 text-xs font-semibold">to</span>

          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "h-10 justify-start text-left font-medium bg-white shadow-sm border-slate-200 text-xs px-3 hover:bg-slate-50",
                  !endDate && "text-slate-500"
                )}
              >
                <CalendarIcon className="mr-2 h-3.5 w-3.5 text-[#17686F]" />
                {endDate ? format(endDate, "dd/MM/yyyy") : "End Date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={(d) => applyRangeFilter(startDate, d)}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      )}

      {(asOfDate || startDate || endDate) && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleReset}
          className="h-10 px-2.5 text-xs text-slate-500 hover:text-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5 mr-1" />
          Reset
        </Button>
      )}

      {/* Action Buttons */}
      {onExportExcel && (
        <Button
          variant="outline"
          onClick={onExportExcel}
          className="h-10 bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 font-bold text-xs shadow-sm"
        >
          <FileSpreadsheet className="mr-1.5 h-4 w-4" />
          Export Excel
        </Button>
      )}

      <Button
        onClick={handleDownloadPDF}
        className="h-10 bg-[#17686F] hover:bg-[#1D3534] text-white font-bold text-xs shadow-md shadow-[#17686F]/20"
      >
        <Download className="mr-1.5 h-4 w-4" />
        Export PDF
      </Button>

      <Button
        variant="outline"
        onClick={() => window.print()}
        className="h-10 text-slate-600 border-slate-200 hover:bg-slate-50 text-xs font-semibold"
      >
        <Printer className="mr-1.5 h-4 w-4 text-slate-400" />
        Print
      </Button>
    </div>
  )
}
