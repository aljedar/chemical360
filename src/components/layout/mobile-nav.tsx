"use client"

import * as React from "react"
import Link from "next/link"
import { Menu, X, LogOut } from "lucide-react"
import { SideNav } from "./side-nav"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { SignOutButton } from "@/components/auth/sign-out-button"
import { BRAND } from "@/lib/brand"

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
        fixed inset-y-0 left-0 z-[101] w-[300px] h-[100dvh] bg-[#17686F] bg-gradient-to-b from-[#17686F] to-[#008F72] border-r border-[#17686F]/20 shadow-2xl flex flex-col transform transition-transform duration-500 ease-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        <div className="h-24 flex items-center justify-between px-8 border-b border-white/10">
          <Link href="/dashboard" className="flex items-center gap-2 group" onClick={() => setIsOpen(false)}>
             <div className="flex items-center gap-2">
               <div className="bg-white/10 text-white p-1 rounded-lg shadow-sm border border-white/20 flex items-center justify-center w-11 h-11">
                 <span className="font-black text-xs tracking-tighter text-white">{BRAND.erpShort}</span>
               </div>
               <div className="flex flex-col">
                 <span className="font-black text-lg tracking-tight text-white leading-none">
                   {BRAND.erpName}
                 </span>
                 <span className="text-[8px] font-bold tracking-[0.18em] text-white/60 uppercase leading-none mt-1">{BRAND.companyShort} Portal</span>
               </div>
             </div>
          </Link>
          <button 
            onClick={() => setIsOpen(false)}
            className="h-10 w-10 text-white/60 hover:bg-white/10 flex items-center justify-center rounded-xl transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pt-4">
          <SideNav role={role} onNavClick={() => setIsOpen(false)} isMobile={true} />
        </div>

        <div className="p-6 mt-auto">
          <div className="bg-white/10 backdrop-blur-md p-3 rounded-2xl border border-white/10 flex items-center gap-3">
             <Avatar className="h-10 w-10 rounded-xl border border-white/20">
                <AvatarImage src={session.user?.image || ""} alt="User Avatar" />
                <AvatarFallback className="rounded-xl bg-white/10 text-white font-bold text-xs">{getInitials(session.user?.name || session.user?.email)}</AvatarFallback>
             </Avatar>
             <div className="flex flex-col min-w-0 text-white flex-1">
                <span className="text-xs font-bold truncate leading-none">{session.user?.name}</span>
                <span className="text-[10px] opacity-60 font-medium mt-1 truncate">{role}</span>
             </div>
             <SignOutButton />
          </div>
        </div>
      </div>
    </div>
  )
}
