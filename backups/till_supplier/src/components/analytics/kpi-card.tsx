import React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface KPICardProps {
  title: string
  value: string
  icon: LucideIcon
  description: string
  trend?: string
  className?: string
}

export function KPICard({ title, value, icon: Icon, description, trend, className }: KPICardProps) {
  // Determine if value is too long and needs smaller text
  const isLongValue = value.length > 8
  const isExtraLongValue = value.length > 12

  return (
    <Card className={cn(
      "relative group overflow-hidden border-0 rounded-[2.5rem] bg-white transition-all duration-500 hover:shadow-[0_20px_50px_rgba(23,104,111,0.1)]",
      className
    )}>
      {/* Subtle Background Accent */}
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-[#17686F]/5 to-transparent rounded-full -mr-16 -mt-16 transition-transform duration-700 group-hover:scale-150" />
      
      <CardContent className="p-8 relative z-10">
        <div className="flex justify-between items-start mb-6">
          <div className="space-y-1.5">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40 leading-none">
              {title}
            </p>
            <div className="flex items-center gap-2">
              <div className="h-1 w-4 bg-[#17686F]/20 rounded-full" />
              <p className="text-[11px] font-bold text-slate-400 truncate max-w-[140px]">
                {description}
              </p>
            </div>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-slate-50 border border-slate-100/50 flex items-center justify-center transition-all duration-500 group-hover:bg-[#17686F] group-hover:text-white group-hover:scale-110 group-hover:rotate-3 shadow-sm">
            <Icon className="h-5 w-5 opacity-40 group-hover:opacity-100 transition-all" />
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex flex-col">
            <h3 className={cn(
              "font-black tracking-tighter text-[#1D3534] leading-tight transition-all duration-300",
              isExtraLongValue ? "text-2xl" : isLongValue ? "text-3xl" : "text-4xl"
            )}>
              {value}
            </h3>
            
            {trend && (
              <div className="mt-2 flex">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-black text-[#17686F] bg-[#17686F]/5 px-3 py-1 rounded-full border border-[#17686F]/10 uppercase tracking-wider">
                  <span className="h-1 w-1 bg-[#17686F] rounded-full animate-pulse" />
                  {trend}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Decorative Line */}
        <div className="absolute bottom-0 left-8 right-8 h-[2px] bg-slate-50 overflow-hidden">
          <div className="h-full w-full bg-gradient-to-r from-[#17686F] to-[#008F72] -translate-x-full group-hover:translate-x-0 transition-transform duration-700" />
        </div>
      </CardContent>
    </Card>
  )
}
