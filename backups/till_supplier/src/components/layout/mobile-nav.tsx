"use client"

import * as React from "react"
import Link from "next/link"
import { Menu, X, LogOut } from "lucide-react"
import { SideNav } from "./side-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"

/* eslint-disable @typescript-eslint/no-explicit-any */
export function MobileNav({ role, session }: any) {
  const [isOpen, setIsOpen] = React.useState(false)

  const getInitials = (name: string | null | undefined) => {
    if (!name) return "U"
    const parts = name.split(" ")
    if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase()
    return name.substring(0, 2).toUpperCase()
  }

  return (
    <div className="lg:hidden">
      {/* TRIGGER */}
      <button 
        onClick={() => setIsOpen(true)}
        className="h-10 w-10 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] text-white rounded-xl flex items-center justify-center transition-all active:scale-90 shadow-lg shadow-[#17686F]/20"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* DRAWER OVERLAY */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-[100] bg-indigo-950/20 backdrop-blur-md transition-all animate-in fade-in duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* DRAWER CONTENT */}
      <div className={`
        fixed inset-y-0 left-0 z-[101] w-[300px] bg-white border-r border-indigo-50 shadow-2xl flex flex-col transform transition-transform duration-500 ease-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="h-20 flex items-center justify-between px-8 border-b border-indigo-50">
          <Link 
            href="/dashboard" 
            className="flex items-center gap-2 group"
            onClick={() => setIsOpen(false)}
          >
             <div className="h-8 w-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                <span className="font-bold text-white text-sm">J</span>
             </div>
             <div className="flex items-center gap-2 scale-90 origin-left">
               <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] text-white p-1.5 px-2.5 rounded-lg shadow-md shadow-[#17686F]/30">
                 <span className="font-black text-xl tracking-tighter leading-none">J</span>
               </div>
               <div className="flex flex-col">
                 <span className="font-black text-xl tracking-tighter text-slate-900 leading-none">
                   JAF <span className="bg-gradient-to-r from-amber-400 to-orange-500 text-transparent bg-clip-text">ARC</span>
                 </span>
                 <span className="text-[9px] font-bold tracking-[0.3em] text-[#17686F] uppercase leading-none mt-0.5">Systems</span>
               </div>
             </div>
          </Link>
          <button 
            onClick={() => setIsOpen(false)}
            className="h-10 w-10 text-slate-400 hover:bg-slate-50 flex items-center justify-center rounded-xl transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pt-4">
          <SideNav role={role} onNavClick={() => setIsOpen(false)} />
        </div>

        <div className="p-6 border-t border-indigo-50 space-y-4">
          <div className="flex items-center gap-3">
             <Avatar className="h-11 w-11 rounded-xl border border-slate-100">
                <AvatarImage src={session.user?.image || ""} alt="User Avatar" />
                <AvatarFallback className="rounded-xl bg-[#17686F]/5 text-[#17686F] font-bold">{getInitials(session.user?.name || session.user?.email)}</AvatarFallback>
             </Avatar>
             <div className="flex flex-col min-w-0">
                <span className="text-sm font-bold text-slate-900 truncate">{session.user?.name}</span>
                <Badge className="text-[10px] w-fit rounded-lg px-2 h-5 bg-[#17686F]/5 text-[#17686F] border-0 mt-1 font-bold">
                   {role}
                </Badge>
             </div>
          </div>
          <Link 
            href="/api/auth/signout" 
            className="flex items-center justify-center gap-2 rounded-xl h-12 w-full text-xs font-bold bg-slate-50 text-slate-500 border border-slate-100 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Link>
        </div>
      </div>
    </div>
  )
}
