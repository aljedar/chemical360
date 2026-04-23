"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { 
  LayoutDashboard, 
  Users, 
  FileText, 
  FileSpreadsheet, 
  Briefcase, 
  ShoppingCart, 
  Box, 
  Receipt, 
  LineChart,
  Settings,
  Zap,
  Cog
} from "lucide-react"

interface SideNavProps {
  role: string
  onNavClick?: () => void
}

export function SideNav({ role, onNavClick }: SideNavProps) {
  const pathname = usePathname()

  // ELEGANT CATEGORIES AND COLORS
  const allNavItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "SALES", "PRODUCTION", "FINANCE"] },
    { name: "Clients", href: "/dashboard/clients", icon: Briefcase, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "SALES"] },
    { name: "Contacts", href: "/dashboard/contacts", icon: Users, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "SALES"] },
    { name: "Enquiries", href: "/dashboard/enquiries", icon: FileText, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "SALES"] },
    { name: "Item Master", href: "/dashboard/item-master", icon: Box, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "PRODUCTION", "SALES"] },
    { name: "Product Builder", href: "/dashboard/product-builder", icon: Cog, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "PRODUCTION"] },
    { name: "Quotations", href: "/dashboard/quotations", icon: FileSpreadsheet, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "SALES"] },
    { name: "Job Orders", href: "/dashboard/job-orders", icon: Briefcase, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "PRODUCTION"] },
    { name: "Procurement", href: "/dashboard/procurement", icon: ShoppingCart, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "PRODUCTION"] },
    { name: "Stock", href: "/dashboard/stock", icon: Box, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "PRODUCTION"] },
    { name: "Invoices", href: "/dashboard/invoices", icon: Receipt, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "FINANCE"] },
    { name: "Analytics", href: "/dashboard/analytics", icon: LineChart, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN", "FINANCE"] },
    { name: "Automation", href: "/dashboard/automation", icon: Zap, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN"] },
    { name: "Settings", href: "/dashboard/settings", icon: Settings, color: "text-[#17686F]", bg: "bg-slate-50", roles: ["ADMIN"] },
  ]

  const navItems = allNavItems.filter(item => item.roles.includes(role))

  return (
    <nav className="flex-1 py-4 px-5 space-y-1 bg-transparent scrollbar-hide">
      {navItems.map((item) => {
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
                : "text-white/60 hover:bg-white/5 hover:text-white"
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
    </nav>
  )
}
