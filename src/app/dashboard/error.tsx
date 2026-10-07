"use client"

import * as React from "react"
import { AlertCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  React.useEffect(() => {
    console.error("Dashboard error boundary caught:", error)
  }, [error])

  return (
    <div className="flex flex-col items-center justify-center p-12 min-h-[500px] bg-white rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6 text-center">
      <div className="h-16 w-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center shadow-sm">
        <AlertCircle className="h-8 w-8" />
      </div>
      <div className="space-y-2 max-w-md">
        <h2 className="text-2xl font-black text-[#1D3534]">Dashboard Encountered an Issue</h2>
        <p className="text-xs text-slate-500">
          An unexpected client exception was captured. You can attempt to reload the view below.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <Button
          onClick={() => reset()}
          className="rounded-xl bg-[#17686F] hover:bg-[#008F72] text-white font-bold uppercase text-[10px] tracking-widest gap-2 px-6 h-11 shadow-lg shadow-[#17686F]/20"
        >
          <RotateCcw className="h-4 w-4" /> Try Again
        </Button>
        <Button
          variant="outline"
          onClick={() => window.location.reload()}
          className="rounded-xl border-slate-200 text-slate-700 font-bold uppercase text-[10px] tracking-widest px-6 h-11"
        >
          Full Reload
        </Button>
      </div>

      {process.env.NODE_ENV === "development" && (
        <pre className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-2xl text-left text-[11px] text-rose-600 font-mono overflow-auto max-w-xl w-full max-h-48">
          {error?.message || "Unknown error"}
          {error?.stack && `\n\n${error.stack}`}
        </pre>
      )}
    </div>
  )
}
