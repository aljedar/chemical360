import React from "react"
import { cn } from "@/lib/utils"
import { LucideIcon } from "lucide-react"

interface PageHeaderProps {
  title: string
  tagline: string
  description: string
  className?: string
  children?: React.ReactNode
  icon?: LucideIcon
}

export function PageHeader({ 
  title, 
  tagline, 
  description, 
  className,
  children,
  icon: Icon
}: PageHeaderProps) {
  // Split title to apply gradient to the last word
  const words = title.split(" ")
  const lastWord = words.pop()
  const mainTitle = words.join(" ")

  return (
    <div className={cn("flex flex-col md:flex-row md:items-end justify-between border-b border-slate-100 pb-8 gap-6", className)}>
      <div className="space-y-2">
         <div className="flex items-center gap-2 text-[#17686F]">
            {Icon && <Icon className="h-4 w-4" />}
            <span className="text-[10px] font-black uppercase tracking-[0.3em]">
              {tagline}
            </span>
         </div>
          <h1 className="text-4xl font-black text-[#1e1b4b] tracking-tight">
            {mainTitle} <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text font-black">{lastWord}</span>
          </h1>
          <p className="text-sm font-medium text-slate-500 max-w-xl leading-relaxed">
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
