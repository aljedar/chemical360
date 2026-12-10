"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { getModulesForRole, ModuleConfig } from "@/lib/registry/module-registry"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { 
  ChevronRight, 
  LayoutDashboard, 
  Briefcase, 
  Cog, 
  ShoppingCart, 
  Receipt,
  Settings,
  FolderClosed,
  BookOpen,
  Wrench
} from "lucide-react"

interface SideNavProps {
  role: string
  onNavClick?: () => void
  isMobile?: boolean
  isCollapsed?: boolean
}

const SECTION_ICONS: Record<string, any> = {
  "Control Panel": LayoutDashboard,
  "Sales": Briefcase,
  "Supply Chain & Stock": ShoppingCart,
  "Engineering & Production": Cog,
  "Maintenance Management": Wrench,
  "Accountant": BookOpen,
  "Reports": Receipt,
  "Human Resources": Briefcase,
  "Administration": Settings
}

export function SideNav({ role, onNavClick, isMobile = false, isCollapsed = false }: SideNavProps) {
  const pathname = usePathname()
  const navItems = getModulesForRole(role)
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  // Group items by section in insertion order
  const sections: { [key: string]: ModuleConfig[] } = {}
  navItems.forEach(item => {
    if (!sections[item.section]) {
      sections[item.section] = []
    }
    sections[item.section].push(item)
  })

  if (isMobile) {
    return (
      <div className="relative w-full h-full min-h-[400px] bg-transparent">
        <div className="py-3 px-4 space-y-2 h-full">
          <h4 className="text-[9px] font-black tracking-[0.25em] text-[#9df2dc] uppercase px-3 mb-4">
            MAIN MENU
          </h4>
          
          {Object.keys(sections).map((sectionTitle) => {
            const Icon = SECTION_ICONS[sectionTitle] || FolderClosed
            const isActiveCategory = sections[sectionTitle].some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))
            const isExpanded = expandedSection === sectionTitle || isActiveCategory
            
            return (
              <div key={sectionTitle} className="flex flex-col space-y-1">
                <button
                  onClick={() => setExpandedSection(isExpanded ? null : sectionTitle)}
                  className={cn(
                    "w-full group flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 ease-out border outline-none",
                    isActiveCategory
                      ? "bg-white/10 text-white shadow-lg shadow-black/5 border-white/10"
                      : "text-white/80 hover:bg-white/10 hover:text-white border-transparent hover:shadow-lg hover:shadow-black/5"
                  )}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={cn(
                      "flex items-center justify-center transition-all p-1.5 rounded-lg h-8 w-8 shrink-0 shadow-sm border",
                      isActiveCategory
                        ? "bg-white/20 text-white border-white/20"
                        : "bg-white/5 text-white/60 group-hover:bg-white/20 group-hover:text-white border-white/5"
                    )}>
                      <Icon className="h-4 w-4 stroke-[2px]" />
                    </div>
                    <span className={cn(
                      "font-medium transition-all text-left leading-tight whitespace-nowrap truncate text-[13px]",
                      isActiveCategory ? "text-white font-bold" : ""
                    )}>{sectionTitle}</span>
                  </div>
                  <ChevronRight className={cn(
                    "h-4 w-4 shrink-0 transition-transform duration-300",
                    isExpanded ? "rotate-90 opacity-100" : "opacity-50"
                  )} />
                </button>
                
                {isExpanded && (
                  <div className="flex flex-col space-y-1 pl-11 pr-2 pb-2 animate-in slide-in-from-top-2 fade-in-0 duration-200">
                    {sections[sectionTitle].map((item) => {
                      const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                      return (
                        <Link 
                          key={item.href} 
                          href={item.href} 
                          onClick={() => {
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
                )}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  return (
    <div className="relative w-full h-full min-h-[400px] bg-transparent">
      <div className={cn("py-3 space-y-2 h-full", isCollapsed ? "px-2" : "px-4")}>
        <h4 className={cn(
          "text-[9px] font-black tracking-[0.25em] text-[#9df2dc] uppercase px-3 transition-all duration-300",
          isCollapsed ? "opacity-0 h-0 overflow-hidden mb-0" : "opacity-100 mb-4"
        )}>
          MAIN MENU
        </h4>
        
        {Object.keys(sections).map((sectionTitle) => {
          const Icon = SECTION_ICONS[sectionTitle] || FolderClosed
          const sectionItems = sections[sectionTitle]
          const isSingleDirect = sectionItems.length === 1
          const isActiveCategory = sectionItems.some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))

          if (isSingleDirect) {
            const target = sectionItems[0]
            return (
              <Link
                key={sectionTitle}
                href={target.href}
                onClick={() => {
                  if (onNavClick) onNavClick()
                }}
                className={cn(
                  "w-full group flex items-center rounded-xl py-3 text-sm font-medium transition-all duration-300 ease-out border outline-none",
                  isCollapsed ? "justify-center px-0" : "justify-between px-3 gap-3",
                  isActiveCategory
                    ? "bg-white/10 text-white shadow-lg shadow-black/5 border-white/10"
                    : "text-white/80 hover:bg-white/10 hover:text-white border-transparent hover:shadow-lg hover:shadow-black/5"
                )}
              >
                <div className={cn("flex items-center flex-1 min-w-0", isCollapsed ? "justify-center" : "gap-3")}>
                  <div className={cn(
                    "flex items-center justify-center transition-all p-1.5 rounded-lg h-8 w-8 shrink-0 shadow-sm border",
                    isActiveCategory
                      ? "bg-white/20 text-white border-white/20"
                      : "bg-white/5 text-white/60 group-hover:bg-white/20 group-hover:text-white border-white/5"
                  )}>
                    <Icon className="h-4 w-4 stroke-[2px]" />
                  </div>
                  <span className={cn(
                    "font-medium transition-all text-left leading-tight whitespace-nowrap truncate text-[13px] duration-300",
                    isActiveCategory ? "text-white font-bold" : "",
                    isCollapsed ? "w-0 opacity-0 overflow-hidden" : "w-auto opacity-100"
                  )}>{sectionTitle}</span>
                </div>
              </Link>
            )
          }

          return (
            <HoverCard 
              key={sectionTitle} 
              openDelay={0} 
              closeDelay={100}
            >
              <HoverCardTrigger asChild>
                <button
                  className={cn(
                    "w-full group flex items-center rounded-xl py-3 text-sm font-medium transition-all duration-300 ease-out border outline-none",
                    isCollapsed ? "justify-center px-0" : "justify-between px-3 gap-3",
                    isActiveCategory
                      ? "bg-white/10 text-white shadow-lg shadow-black/5 border-white/10"
                      : "text-white/80 hover:bg-white/10 hover:text-white border-transparent hover:shadow-lg hover:shadow-black/5 data-[state=open]:bg-white/10 data-[state=open]:text-white data-[state=open]:border-transparent"
                  )}
                  onClick={(e) => e.preventDefault()}
                >
                  <div className={cn("flex items-center flex-1 min-w-0", isCollapsed ? "justify-center" : "gap-3")}>
                    <div className={cn(
                      "flex items-center justify-center transition-all p-1.5 rounded-lg h-8 w-8 shrink-0 shadow-sm border",
                      isActiveCategory
                        ? "bg-white/20 text-white border-white/20"
                        : "bg-white/5 text-white/60 group-hover:bg-white/20 group-hover:text-white border-white/5 group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white"
                    )}>
                      <Icon className="h-4 w-4 stroke-[2px]" />
                    </div>
                    <span className={cn(
                      "font-medium transition-all text-left leading-tight whitespace-nowrap truncate text-[13px] duration-300",
                      isActiveCategory ? "text-white font-bold" : "group-data-[state=open]:text-white group-data-[state=open]:font-bold",
                      isCollapsed ? "w-0 opacity-0 overflow-hidden" : "w-auto opacity-100"
                    )}>{sectionTitle}</span>
                  </div>
                  <ChevronRight className={cn(
                    "h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100 group-data-[state=open]:opacity-100 transition-opacity translate-x-0 group-hover:translate-x-1 group-data-[state=open]:translate-x-1",
                    isCollapsed ? "hidden" : "block"
                  )} />
                </button>
              </HoverCardTrigger>
              
              <HoverCardContent 
                side="right" 
                sideOffset={16} 
                align="start" 
                className="w-64 p-3 bg-gradient-to-b from-[#17686F] to-[#008F72] border border-white/10 shadow-2xl rounded-2xl"
              >
                <div className="space-y-1">
                  {sections[sectionTitle].map((item) => {
                    const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                    return (
                      <Link 
                        key={item.href} 
                        href={item.href} 
                        onClick={() => {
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
              </HoverCardContent>
            </HoverCard>
          )
        })}
      </div>
    </div>
  )
}
