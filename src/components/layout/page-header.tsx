import React from "react"
import { cn } from "@/lib/utils"

interface PageHeaderProps {
  title: string
  tagline: string
  description: string
  className?: string
  children?: React.ReactNode
}

export function PageHeader({ 
  title, 
  tagline, 
  description, 
  className,
  children 
}: PageHeaderProps) {
  return (
    <div className={cn("flex items-end justify-between border-b border-slate-100 pb-6", className)}>
      <div>
         <div className="flex items-center gap-3 mb-2">
            <div className="h-2 w-8 bg-[#17686F] rounded-full" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">
              {tagline}
            </span>
         </div>
         <h1 className="text-4xl font-extrabold text-[#1D3534] tracking-tight">
           {title}
         </h1>
         <p className="text-sm font-medium text-slate-500 mt-2 max-w-md leading-relaxed">
           {description}
         </p>
      </div>
      {children && (
        <div className="flex items-center gap-3">
          {children}
        </div>
      )}
    </div>
  )
}
