/* eslint-disable @typescript-eslint/no-explicit-any */
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { LogOut, Bell, Search as SearchIcon, Cloud } from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import { SideNav } from "@/components/layout/side-nav"
import { MobileNav } from "@/components/layout/mobile-nav"
import { SignOutButton } from "@/components/auth/sign-out-button"

export const dynamic = "force-dynamic"

import { ErrorBoundary } from "@/components/shared/error-boundary"
import { TeamChatWidget } from "@/components/chat/team-chat-widget"
import { Breadcrumbs } from "@/components/layout/breadcrumbs"
import { AutoRefresh } from "@/components/auto-refresh"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session: any = await getServerSession(authOptions)

  if (!session) {
    redirect("/login")
  }

  const role = session.user?.role || "ADMIN"

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U"
    const parts = name.split(" ")
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.substring(0, 2).toUpperCase()
  }

  return (
    <div className="flex h-screen w-full bg-[#f8f9fd] font-sans antialiased text-slate-900 overflow-hidden">
      {/* SIDEBAR - INDUSTRIAL TEAL */}
      <aside className="hidden lg:flex w-[340px] bg-gradient-to-b from-[#17686F] to-[#008F72] flex-col fixed inset-y-0 left-0 z-50 border-r border-[#17686F]/20 shadow-xl shadow-[#17686F]/20">
        <div className="h-24 flex items-center px-10">
          <Link href="/dashboard" className="flex items-center gap-2 group">
             <div className="flex items-center gap-2">
               <div className="bg-white/10 text-white p-1 rounded-lg shadow-sm border border-white/20 flex items-center justify-center w-11 h-11">
                 <img src="/logo-jsf.png" alt="JSF" className="w-8 h-8 object-contain brightness-0 invert" />
               </div>
               <div className="flex flex-col">
                 <span className="font-black text-2xl tracking-tighter text-white leading-none">
                   ARC
                 </span>
                 <span className="text-[8px] font-black tracking-[0.4em] text-white/50 uppercase leading-none mt-1">Systems</span>
               </div>
             </div>
          </Link>
        </div>
        
        <nav className="flex-1 overflow-y-auto flex flex-col premium-scrollbar pl-2 pr-1.5">
          <SideNav role={role} />
        </nav>

        {/* SIDEBAR FOOTER - STORAGE & PROFILE & LOGO */}
        <div className="p-6 space-y-6 mt-auto">


          {/* USER PROFILE CARD */}
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
             <Avatar className="h-10 w-10 rounded-xl border border-white/20">
                <AvatarImage src={session.user?.image || ""} alt="User Avatar" />
                <AvatarFallback className="rounded-xl bg-white/10 text-white font-bold text-xs">{getInitials(session.user?.name || session.user?.email)}</AvatarFallback>
             </Avatar>
             <div className="flex flex-col min-w-0 text-white">
                <span className="text-xs font-bold truncate leading-none">{session.user?.name}</span>
                <span className="text-[10px] opacity-60 font-medium mt-1 truncate">{role}</span>
             </div>
             <SignOutButton />
          </div>

        </div>
      </aside>
      
      {/* MAIN VIEWPORT */}
      <div className="flex-1 flex flex-col min-h-screen lg:pl-[340px] w-full">
        <header className="h-20 bg-white/70 backdrop-blur-xl flex items-center justify-between px-6 lg:px-12 sticky top-0 z-40 border-b border-indigo-50/50">
          <div className="flex items-center gap-6 flex-1 max-w-4xl">
             <Link href="/dashboard" className="lg:hidden flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-[#17686F] flex items-center justify-center">
                   <span className="font-bold text-white text-sm">A</span>
                </div>
             </Link>
             
             <div className="hidden md:flex items-center flex-1 max-w-md bg-slate-100/50 border border-slate-200/50 rounded-2xl px-5 py-2.5 text-slate-400 transition-all focus-within:bg-white focus-within:shadow-lg focus-within:shadow-indigo-100/30 focus-within:border-indigo-100">
                <SearchIcon className="h-4 w-4 mr-3 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Universal Research..." 
                  className="bg-transparent border-none outline-none text-xs font-medium text-slate-900 w-full placeholder:text-slate-400"
                />
                <div className="ml-auto flex items-center gap-1 opacity-40">
                   <div className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-bold tracking-tighter">⌘</div>
                   <div className="px-1.5 py-0.5 rounded border border-slate-300 text-[10px] font-bold">K</div>
                </div>
             </div>
          </div>
          
          <div className="flex items-center gap-6">
             <div className="hidden lg:flex items-center gap-6">
                <div className="flex flex-col items-end">
                   <span className="text-[10px] font-black text-[#17686F] uppercase tracking-[0.2em]">{new Date().toLocaleDateString('en-GB', { weekday: 'long' })}</span>
                   <span className="text-sm font-bold text-slate-900 mt-0.5">{new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                </div>
             </div>

             <div className="flex items-center gap-2">
                <div className="relative p-2.5 text-slate-400 hover:text-[#17686F] transition-all cursor-pointer bg-slate-50/80 rounded-xl border border-indigo-50/50 hover:bg-white hover:shadow-lg hover:shadow-indigo-100/30">
                   <Bell className="h-5 w-5" />
                   <div className="absolute top-2.5 right-2.5 h-2 w-2 bg-rose-500 rounded-full border-2 border-white" />
                </div>
                
                <div className="p-2.5 text-slate-400 hover:text-[#17686F] transition-all cursor-pointer bg-slate-50/80 rounded-xl border border-indigo-50/50 hover:bg-white hover:shadow-lg hover:shadow-indigo-100/30">
                   <Cloud className="h-5 w-5" />
                </div>

                <div className="px-3 py-1 bg-white rounded-xl border border-slate-100 shadow-sm flex items-center justify-center ml-2 hover:shadow-md transition-all cursor-pointer">
                   <img src="/logo-jsf.png" alt="JSF Logo" className="h-7 w-auto object-contain" />
                </div>
             </div>

             <div className="lg:hidden ml-2">
                <MobileNav role={role} session={session} />
             </div>
          </div>
        </header>
        
        <main className="flex-1 p-6 lg:p-10 w-full relative overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-200">
          {/* BACKGROUND DECORATION */}
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-indigo-200/20 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2 -z-10" />
          <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-violet-200/20 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/2 -z-10" />

          <div className="max-w-7xl mx-auto h-full relative z-10">
             <Breadcrumbs />
             <ErrorBoundary>
                {children}
             </ErrorBoundary>
          </div>
        </main>
      </div>
      <TeamChatWidget currentUserEmail={session.user?.email} />
      <AutoRefresh intervalMs={10000} />
    </div>
  )
}
