"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { getModulesForRole, ModuleConfig } from "@/lib/registry/module-registry"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { 
  ChevronRight, 
  LayoutDashboard, 
  Briefcase, 
  Cog, 
  ShoppingCart, 
  Receipt,
  Settings,
  FolderClosed,
  BookOpen
} from "lucide-react"

interface SideNavProps {
  role: string
  onNavClick?: () => void
}

const SECTION_ICONS: Record<string, any> = {
  "Control Panel": LayoutDashboard,
  "CRM & Commerce": Briefcase,
  "Engineering & Production": Cog,
  "Supply Chain & Stock": ShoppingCart,
  "Finance & Human Resources": Receipt,
  "Accounting": BookOpen,
  "Administration": Settings
}

export function SideNav({ role, onNavClick }: SideNavProps) {
  const pathname = usePathname()
  const navItems = getModulesForRole(role)

  // Group items by section in insertion order
  const sections: { [key: string]: ModuleConfig[] } = {}
  navItems.forEach(item => {
    if (!sections[item.section]) {
      sections[item.section] = []
    }
    sections[item.section].push(item)
  })

  // State to manage which popover is currently open
  const [openPopover, setOpenPopover] = useState<string | null>(null)

  return (
    <div className="relative w-full h-full min-h-[400px] bg-transparent">
      <div className="py-3 px-4 space-y-2 h-full">
        <h4 className="text-[9px] font-black tracking-[0.25em] text-[#9df2dc] uppercase px-3 mb-4">
          MAIN MENU
        </h4>
        
        {Object.keys(sections).map((sectionTitle) => {
          const Icon = SECTION_ICONS[sectionTitle] || FolderClosed
          const isActiveCategory = sections[sectionTitle].some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))
          const isOpen = openPopover === sectionTitle
          
          return (
            <Popover 
              key={sectionTitle} 
              open={isOpen} 
              onOpenChange={(open) => setOpenPopover(open ? sectionTitle : null)}
            >
              <PopoverTrigger asChild>
                <button
                  className={cn(
                    "w-full group flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 ease-out border outline-none",
                    isActiveCategory || isOpen
                      ? "bg-white/10 text-white shadow-lg shadow-black/5 border-white/10"
                      : "text-white/80 hover:bg-white/10 hover:text-white border-transparent hover:shadow-lg hover:shadow-black/5"
                  )}
                  onMouseEnter={() => setOpenPopover(sectionTitle)}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={cn(
                      "flex items-center justify-center transition-all p-1.5 rounded-lg h-8 w-8 shrink-0 shadow-sm border",
                      isActiveCategory || isOpen
                        ? "bg-white/20 text-white border-white/20"
                        : "bg-white/5 text-white/60 group-hover:bg-white/20 group-hover:text-white border-white/5"
                    )}>
                      <Icon className="h-4 w-4 stroke-[2px]" />
                    </div>
                    <span className={cn(
                      "font-medium transition-all text-left leading-tight",
                      (isActiveCategory || isOpen) ? "text-white font-bold" : ""
                    )}>{sectionTitle}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity translate-x-0 group-hover:translate-x-1" />
                </button>
              </PopoverTrigger>
              
              <PopoverContent 
                side="right" 
                sideOffset={16} 
                align="start" 
                className="w-64 p-3 bg-gradient-to-b from-[#115056] to-[#0A383D] border border-white/10 shadow-2xl rounded-2xl"
                onMouseEnter={() => setOpenPopover(sectionTitle)}
                onMouseLeave={() => setOpenPopover(null)}
              >
                <div className="space-y-1">
                  <h4 className="text-[10px] font-black uppercase tracking-widest text-[#9df2dc] mb-3 px-2">
                    {sectionTitle}
                  </h4>
                  {sections[sectionTitle].map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                    return (
                      <Link 
                        key={item.href} 
                        href={item.href} 
                        onClick={() => {
                          setOpenPopover(null)
                          if (onNavClick) onNavClick()
                        }}
                        className={cn(
                          "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300 ease-out outline-none",
                          isActive 
                            ? "bg-white/10 text-white shadow-lg shadow-black/5 border border-white/10" 
                            : "text-white/70 hover:bg-white/10 hover:text-white border border-transparent"
                        )}
                      >
                        <div className={cn(
                           "flex items-center justify-center transition-all p-1.5 rounded-lg h-7 w-7 shrink-0",
                           isActive 
                            ? "bg-white/20 text-white font-bold" 
                            : "bg-transparent text-white/40 group-hover:text-white"
                        )}>
                           <item.icon className={cn("h-4 w-4", isActive ? "stroke-[2.5px]" : "stroke-[2px]")} />
                        </div>
                        <span className={cn(
                          "flex-1 transition-all",
                          isActive ? "font-bold tracking-tight" : "font-medium"
                        )}>{item.name}</span>
                      </Link>
                    )
                  })}
                </div>
              </PopoverContent>
            </Popover>
          )
        })}
      </div>
    </div>
  )
}
