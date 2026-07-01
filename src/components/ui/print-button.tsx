"use client"

import React from "react"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"

export function PrintButton({ 
  className = "rounded-xl h-12 font-bold uppercase tracking-widest text-[11px] px-8 border-slate-200 text-slate-500 hover:bg-slate-50 flex items-center gap-3",
  children = "Print Report"
}: { 
  className?: string,
  children?: React.ReactNode 
}) {
  return (
    <Button variant="outline" onClick={() => window.print()} className={className}>
      <Printer className="h-4 w-4" /> {children}
    </Button>
  )
}
