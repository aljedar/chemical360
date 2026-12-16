"use client"

import * as React from "react"
import Link from "next/link"
import { Bell, Search as SearchIcon, Cloud, Menu, ArrowRight } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { SideNav } from "@/components/layout/side-nav"
import { MobileNav } from "@/components/layout/mobile-nav"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { ErrorBoundary } from "@/components/shared/error-boundary"
import { TeamChatWidget } from "@/components/chat/team-chat-widget"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { AutoRefresh } from "@/components/auto-refresh"
import { CommandMenu } from "@/components/layout/command-menu"
import { WeatherWidget } from "@/components/layout/weather-widget"
import { NotificationFeed } from "@/components/layout/notification-feed"
import { UaeClock } from "@/components/layout/uae-clock"
import { cn } from "@/lib/utils"
import { PreviewProvider } from "@/components/shared/preview-context"
import { PreviewModeStyles } from "@/components/layout/preview-mode-styles"
import { Suspense } from "react"
import { BRAND } from "@/lib/brand"

export function ClientDashboardLayout({ 
  children, 
  session, 
  role,
  initials 
}: any) {
  const [isCollapsed, setIsCollapsed] = React.useState(false)
  const [commandOpen, setCommandOpen] = React.useState(false)

  return (
    <PreviewProvider>
      <Suspense fallback={null}>
        <PreviewModeStyles />
      </Suspense>
      <div className="flex h-screen w-full bg-[#f8f9fd] font-sans antialiased text-slate-900 overflow-hidden">
      <CommandMenu open={commandOpen} setOpen={setCommandOpen} />
      {/* SIDEBAR - INDUSTRIAL TEAL */}
      <aside className={cn(
        "hidden lg:flex bg-gradient-to-b from-[#17686F] to-[#008F72] flex-col fixed inset-y-0 left-0 z-50 border-r border-[#17686F]/20 shadow-xl shadow-[#17686F]/20 transition-all duration-300 ease-in-out",
        isCollapsed ? "w-24" : "w-[288px]"
      )}>
        <div className="h-24 flex items-center px-6 justify-center">
          <Link href="/dashboard" className="flex items-center gap-2 group">
             <div className="flex items-center justify-center">
               <div className="bg-white/10 text-white p-1 rounded-lg shadow-sm border border-white/20 flex items-center justify-center w-11 h-11 shrink-0">
                 <span className="font-black text-xs tracking-tighter text-white">{BRAND.erpShort}</span>
               </div>
               <div className={cn(
                 "flex flex-col ml-3 transition-all duration-300 overflow-hidden whitespace-nowrap",
                 isCollapsed ? "w-0 opacity-0" : "w-[155px] opacity-100"
               )}>
                 <span className="font-black text-lg tracking-tight text-white leading-none">{BRAND.erpName}</span>
                 <span className="text-[8px] font-bold tracking-[0.18em] text-white/60 uppercase leading-none mt-1">{BRAND.companyShort} Portal</span>
               </div>
             </div>
          </Link>
        </div>
        
        <nav className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col premium-scrollbar pl-2 pr-1.5 pb-4">
          <SideNav role={role} isCollapsed={isCollapsed} />
        </nav>

        {/* SIDEBAR FOOTER - PROFILE */}
        <div className="p-4 mt-auto">
          <div className={cn(
            "bg-white/10 backdrop-blur-md rounded-2xl border border-white/10 flex items-center transition-all duration-300 overflow-hidden",
            isCollapsed ? "p-2 justify-center" : "p-3 gap-3"
          )}>
             <Avatar className="h-10 w-10 rounded-xl border border-white/20 shrink-0">
                <AvatarImage src={session?.user?.image || ""} alt="User Avatar" />
                <AvatarFallback className="rounded-xl bg-white/10 text-white font-bold text-xs">{initials}</AvatarFallback>
             </Avatar>
             <div className={cn(
               "flex flex-col min-w-0 text-white transition-all duration-300",
               isCollapsed ? "w-0 opacity-0 hidden" : "w-auto opacity-100"
             )}>
                <span className="text-xs font-bold truncate leading-none">{session?.user?.name}</span>
                <span className="text-[10px] opacity-60 font-medium mt-1 truncate">{role}</span>
             </div>
             {!isCollapsed && <SignOutButton />}
          </div>
        </div>
      </aside>
      
      {/* MAIN VIEWPORT */}
      <div className={cn(
        "flex-1 flex flex-col min-h-screen w-full min-w-0 transition-all duration-300 ease-in-out",
        isCollapsed ? "lg:pl-24" : "lg:pl-[288px]"
      )}>
        <header className="h-20 bg-white/70 backdrop-blur-xl flex items-center justify-between px-4 lg:px-8 sticky top-0 z-40 border-b border-indigo-50/50">
          <div className="flex items-center gap-4 flex-1 max-w-4xl">
             {/* Sidebar toggle hidden for testing as requested */}
             <div className="relative hidden items-center">
               <button 
                 onClick={() => setIsCollapsed(!isCollapsed)}
                 className="relative flex p-2.5 text-slate-500 hover:text-[#17686F] transition-all bg-slate-50 rounded-xl border border-slate-100 hover:bg-white hover:shadow-md active:scale-95 group"
               >
                 <Menu className="h-5 w-5 group-hover:scale-110 transition-transform" />
                 {isCollapsed && (
                   <span className="absolute -top-1 -right-1 flex h-3 w-3">
                     <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#17686F] opacity-75"></span>
                     <span className="relative inline-flex rounded-full h-3 w-3 bg-[#17686F] border-2 border-white"></span>
                   </span>
                 )}
               </button>
             </div>

             <Link href="/dashboard" className="lg:hidden flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#17686F] flex items-center justify-center">
                   <span className="font-bold text-white text-sm">A</span>
                </div>
             </Link>
             
             <div 
               onClick={() => setCommandOpen(true)}
               className="hidden md:flex items-center flex-1 max-w-md cursor-pointer bg-slate-100/50 border border-slate-200/50 rounded-2xl px-5 py-2.5 text-slate-400 transition-all hover:bg-white hover:shadow-lg hover:shadow-indigo-100/30 hover:border-indigo-100"
             >
                <SearchIcon className="h-4 w-4 mr-3 text-slate-400" />
                <span className="text-xs font-medium text-slate-400 w-full">
                  Universal Research...
                </span>
                <div className="ml-auto flex items-center gap-1 opacity-40">
                   <div className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-bold tracking-tighter">⌘</div>
                   <div className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-bold">K</div>
                </div>
             </div>
          </div>
          
          <div className="flex items-center gap-6">
             <div className="hidden lg:flex items-center gap-5">
                <UaeClock />
                <div className="h-7 w-px bg-slate-200/80" />
                <div className="flex flex-col items-end">
                   <span className="text-[10px] font-black text-[#17686F] uppercase tracking-[0.2em]">{new Date().toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Asia/Dubai' })}</span>
                   <span className="text-sm font-bold text-slate-900 mt-0.5">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' })}</span>
                </div>
             </div>

             <div className="flex items-center gap-2">
                <NotificationFeed />
                
                <WeatherWidget />

                <div className="px-3 py-1 bg-white rounded-xl border border-slate-100 shadow-sm flex items-center justify-center ml-2 hover:shadow-md transition-all cursor-pointer">
                   <img src="/rcc-logo.png" alt="Rockany Construction Chemicals" className="h-7 w-auto object-contain" />
                </div>
             </div>

             <div className="lg:hidden ml-2">
                <MobileNav role={role} session={session} />
             </div>
          </div>
        </header>
        
        <main className="flex-1 p-4 lg:p-6 w-full relative overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200">
          {/* BACKGROUND DECORATION */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-200/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 -z-10" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-200/20 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2 -z-10" />

          <div className="w-full h-full relative z-10">
             <Breadcrumbs />
             <ErrorBoundary>
                {children}
             </ErrorBoundary>
          </div>
        </main>
      </div>
      <TeamChatWidget currentUserEmail={session?.user?.email} />
      <AutoRefresh intervalMs={30000} />
    </div>
    </PreviewProvider>
  )
}
