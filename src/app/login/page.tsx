import { LoginForm } from "@/components/auth/login-form"
import { Metadata } from "next"
import { BRAND } from "@/lib/brand"

export const metadata: Metadata = {
  title: `${BRAND.erpName} | ${BRAND.companyShort}`,
  description: `${BRAND.tagline} — ${BRAND.companyName}`,
}

export default function LoginPage() {
  return (
    <div className="min-h-screen w-full bg-[#050B0B] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#17686F]/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#07292A]/40 blur-[120px] rounded-full pointer-events-none" />
      
      <div className="w-full max-w-[420px] z-10 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="h-16 w-16 rounded-3xl bg-gradient-to-br from-[#17686F] to-[#07292A] flex items-center justify-center shadow-2xl shadow-[#17686F]/20 mb-2">
            <span className="text-white font-black text-lg tracking-tighter">{BRAND.erpShort}</span>
          </div>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">
              {BRAND.portalTitle}
            </h1>
            <p className="text-[#17686F] text-xs font-bold uppercase tracking-[0.25em]">
              {BRAND.tagline}
            </p>
          </div>
        </div>

        <div className="bg-white/[0.03] backdrop-blur-2xl border border-white/[0.08] p-10 rounded-[40px] shadow-2xl shadow-black/50 relative group">
          <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent rounded-[40px] pointer-events-none" />
          <LoginForm />
        </div>

        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-6">
            <div className="h-px w-8 bg-white/10" />
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none">
              System v1.0.4
            </span>
            <div className="h-px w-8 bg-white/10" />
          </div>
        </div>
      </div>
    </div>
  )
}
