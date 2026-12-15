"use client"

import { useState } from "react"
import { signIn } from "next-auth/react"
import { useRouter } from "next/navigation"
import { Lock, UserCheck, ArrowRight, ShieldCheck, Info, Eye, EyeOff } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import Link from "next/link"
import { BRAND } from "@/lib/brand"

export default function EmployeeLoginPage() {
  const router = useRouter()
  const [internalId, setInternalId] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    const trimmedId = internalId.trim().toUpperCase()
    if (!trimmedId) {
      setErrorMessage("Please enter your Internal Employee ID.")
      return
    }
    if (!password) {
      setErrorMessage("Please enter your password.")
      return
    }

    setIsLoading(true)

    try {
      const res = await signIn("credentials", {
        username: trimmedId,
        password,
        redirect: false,
      })

      if (res?.error) {
        setErrorMessage("Invalid Employee ID or password. Please check your credentials or contact HR.")
        toast.error("Authentication failed")
      } else {
        toast.success("Welcome to Employee Portal")
        router.push("/emp")
        router.refresh()
      }
    } catch (err: any) {
      setErrorMessage("A network or server error occurred. Please try again.")
      toast.error("Sign in failed")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-[100dvh] w-full bg-gradient-to-br from-[#0F2426] via-[#17383B] to-[#0A1819] flex items-center justify-center p-3 sm:p-6 lg:p-8 relative overflow-x-hidden">
      {/* Decorative ambient background glows */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#17686F]/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-sm sm:max-w-md relative z-10 my-auto py-4">
        {/* Top Header Card */}
        <div className="bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl shadow-black/40 text-white">
          <div className="flex flex-col items-center text-center space-y-3 mb-6 sm:mb-8">
            <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl bg-gradient-to-tr from-[#17686F] to-emerald-400 p-0.5 shadow-lg shadow-emerald-500/20">
              <div className="h-full w-full bg-[#102A2D] rounded-[14px] flex items-center justify-center">
                <UserCheck className="h-7 w-7 sm:h-8 sm:w-8 text-emerald-400" />
              </div>
            </div>
            <div>
              <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-400/10 text-emerald-300 border border-emerald-400/30">
                Staff Self-Service
              </span>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white mt-2">
                Employee Portal
              </h1>
              <p className="text-xs text-slate-300 mt-1 font-medium">
                {BRAND.erpName} • {BRAND.companyFull}
              </p>
            </div>
          </div>

          {/* Helper callout banner */}
          <div className="mb-5 sm:mb-6 p-3 sm:p-3.5 rounded-xl sm:rounded-2xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-start gap-2.5">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-emerald-400" />
            <div className="space-y-0.5 text-[11px] leading-relaxed">
              <p className="font-bold text-white">Login Instructions:</p>
              <p>Username: Your <strong className="text-emerald-300">Internal ID</strong> (e.g. <span className="font-mono font-bold">PS2304</span>)</p>
              <p>Default Password: <span className="font-mono font-bold text-emerald-300">000000</span></p>
            </div>
          </div>

          {errorMessage && (
            <div className="mb-5 sm:mb-6 p-3.5 rounded-xl sm:rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              {errorMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            <div>
              <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300 mb-2">
                Internal Employee ID
              </label>
              <div className="relative">
                <Input
                  type="text"
                  placeholder="e.g. PS2304"
                  value={internalId}
                  onChange={(e) => setInternalId(e.target.value.toUpperCase())}
                  required
                  autoFocus
                  className="h-12 min-h-[48px] bg-black/20 border-white/10 text-white placeholder:text-slate-400 font-mono font-bold tracking-wider rounded-xl px-4 text-base focus:border-emerald-400 focus:ring-emerald-400/20"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-300">
                  Password
                </label>
                <span className="text-[10px] text-slate-400">Default: 000000</span>
              </div>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="h-12 min-h-[48px] bg-black/20 border-white/10 text-white placeholder:text-slate-400 font-mono tracking-widest rounded-xl px-4 pr-11 text-base focus:border-emerald-400 focus:ring-emerald-400/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition-colors p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 min-h-[48px] rounded-xl bg-gradient-to-r from-emerald-500 to-[#17686F] hover:from-emerald-600 hover:to-[#135359] text-white font-black text-sm tracking-wide shadow-lg shadow-emerald-500/25 transition-all flex items-center justify-center gap-2 group cursor-pointer active:scale-[0.98] touch-manipulation"
            >
              {isLoading ? (
                <span>Verifying...</span>
              ) : (
                <>
                  <span>Sign In to Self-Service</span>
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </Button>
          </form>

          {/* Footer Navigation */}
          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400 text-center sm:text-left">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              Secure Staff Session
            </span>
            <Link
              href="/login"
              className="hover:text-emerald-300 transition-colors font-semibold underline underline-offset-4 py-1"
            >
              Admin & HR Login →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
