"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ChevronRight, Home } from "lucide-react"
import { cn } from "@/lib/utils"

export function Breadcrumbs() {
  const pathname = usePathname()
  
  // Split path into segments and filter out empty strings
  const segments = pathname.split("/").filter(Boolean)
  
  // Don't show breadcrumbs on the main dashboard home
  if (segments.length <= 1 && segments[0] === "dashboard") {
    return null
  }

  // Map segments to human-readable titles and build cumulative paths
  const breadcrumbItems = segments.map((segment, index) => {
    const path = `/${segments.slice(0, index + 1).join("/")}`
    
    // Formatting: capitalized, replacing hyphens with spaces
    let title = segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, " ")
    
    // Custom labels for specific routes
    if (segment === "dashboard") title = "Home"
    if (segment === "grn") title = "Receipts"
    if (segment === "min") title = "Releases"
    if (segment === "stadj") title = "Adjustments"
    
    return { title, path, isLast: index === segments.length - 1 }
  })

  return (
    <nav className="flex items-center gap-2 mb-8 bg-white/50 backdrop-blur-md border border-slate-100 px-4 py-2 rounded-2xl w-fit shadow-sm">
      <Link 
        href="/dashboard"
        className="text-slate-400 hover:text-[#17686F] transition-colors p-1"
      >
        <Home className="h-3.5 w-3.5" />
      </Link>
      
      {breadcrumbItems.map((item, index) => (
        <React.Fragment key={item.path}>
          <ChevronRight className="h-3 w-3 text-slate-300 shrink-0" />
          <Link
            href={item.path}
            className={cn(
              "text-[10px] font-black uppercase tracking-[0.1em] transition-colors",
              item.isLast 
                ? "text-[#17686F] pointer-events-none" 
                : "text-slate-400 hover:text-[#17686F]"
            )}
          >
            {item.title}
          </Link>
        </React.Fragment>
      ))}
    </nav>
  )
}
