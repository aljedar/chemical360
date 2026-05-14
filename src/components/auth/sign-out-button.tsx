"use client"

import { signOut } from "next-auth/react"
import { LogOut } from "lucide-react"
import { cn } from "@/lib/utils"

interface SignOutButtonProps {
  className?: string
  variant?: "icon" | "full"
}

export function SignOutButton({ className, variant = "icon" }: SignOutButtonProps) {
  const handleSignOut = () => {
    signOut({ callbackUrl: "/login" })
  }

  if (variant === "full") {
    return (
      <button 
        onClick={handleSignOut}
        className={cn(
          "flex items-center justify-center gap-2 rounded-xl h-12 w-full text-xs font-bold bg-slate-50 text-slate-500 border border-slate-100 hover:bg-rose-50 hover:text-rose-500 hover:border-rose-100 transition-all",
          className
        )}
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    )
  }

  return (
    <button 
      onClick={handleSignOut}
      className={cn("ml-auto p-2 text-white/40 hover:text-white transition-colors", className)}
    >
      <LogOut className="h-4 w-4" />
    </button>
  )
}
