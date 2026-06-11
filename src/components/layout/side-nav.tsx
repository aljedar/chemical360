"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { getModulesForRole, ModuleConfig } from "@/lib/registry/module-registry"
import { motion, AnimatePresence } from "framer-motion"
import { 
  ChevronRight, 
  ChevronLeft, 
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
  "CONTROL PANEL": LayoutDashboard,
  "CRM & COMMERCE": Briefcase,
  "ENGINEERING & PRODUCTION": Cog,
  "SUPPLY CHAIN & STOCK": ShoppingCart,
  "FINANCE & HUMAN RESOURCES": Receipt,
  "ACCOUNTING": BookOpen,
  "ADMINISTRATION": Settings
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

  // Initialize state synchronously so it opens instantly on load
  const [activeSection, setActiveSection] = useState<string | null>(() => {
    for (const [sectionTitle, items] of Object.entries(sections)) {
      if (items.some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))) {
        return sectionTitle;
      }
    }
    return null;
  });

  // Track pathname changes to auto-open when navigating to a NEW section from outside
  useEffect(() => {
    let foundSection = null;
    for (const [sectionTitle, items] of Object.entries(sections)) {
      if (items.some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))) {
        foundSection = sectionTitle;
        break;
      }
    }
    if (foundSection && activeSection !== foundSection) {
      setActiveSection(foundSection);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  return (
    <div className="relative w-full h-full min-h-[400px] overflow-hidden bg-transparent">
      <AnimatePresence initial={false} mode="wait">
        {!activeSection ? (
          <motion.div
            key="main-menu"
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 py-3 px-4 space-y-2 overflow-y-auto premium-scrollbar"
          >
            <h4 className="text-[9px] font-black tracking-[0.25em] text-[#9df2dc] uppercase px-3 mb-4">
              MAIN MENU
            </h4>
            
            {Object.keys(sections).map((sectionTitle) => {
              const Icon = SECTION_ICONS[sectionTitle] || FolderClosed
              const isActiveCategory = sections[sectionTitle].some(item => pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href)))
              
              return (
                <button
                  key={sectionTitle}
                  onClick={() => setActiveSection(sectionTitle)}
                  className={cn(
                    "w-full group flex items-center justify-between gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-300 ease-out border",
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
                      "font-medium transition-all text-left leading-tight",
                      isActiveCategory ? "text-white font-bold" : ""
                    )}>{sectionTitle}</span>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 opacity-50 group-hover:opacity-100 transition-opacity translate-x-0 group-hover:translate-x-1" />
                </button>
              )
            })}
          </motion.div>
        ) : (
          <motion.div
            key="sub-menu"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 py-3 px-4 flex flex-col h-full"
          >
            <button
              onClick={() => setActiveSection(null)}
              className="group flex items-center gap-2 text-[10px] font-black tracking-[0.2em] text-[#9df2dc] hover:text-white uppercase px-3 py-3 mb-4 transition-colors w-full text-left bg-black/10 hover:bg-black/20 rounded-xl border border-white/5"
            >
              <ChevronLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              {activeSection}
            </button>
            
            <div className="space-y-1 flex-1 overflow-y-auto premium-scrollbar pr-2">
              {sections[activeSection]?.map((item) => {
                const isActive = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href))
                
                return (
                  <Link 
                    key={item.href} 
                    href={item.href} 
                    onClick={onNavClick}
                    className={cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all duration-300 ease-out",
                      isActive 
                        ? "bg-white/10 text-white shadow-lg shadow-black/5 border border-white/10" 
                        : "text-white/60 hover:bg-white/5 hover:text-white border border-transparent"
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
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
