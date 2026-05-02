"use client"
import { Button } from "@/components/ui/button"
import { Printer } from "lucide-react"

export function PrintSpecsButton() {
  return (
    <Button 
      variant="outline" 
      onClick={() => window.print()}
      className="h-12 rounded-xl bg-white border-slate-100 text-[#636E72] font-black uppercase text-[10px] tracking-widest px-6 shadow-sm"
    >
      <Printer className="h-4 w-4 mr-3" /> Print Specs
    </Button>
  )
}
