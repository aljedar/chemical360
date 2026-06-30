/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */
"use client"

import * as React from "react"
import {
  Palette, Bell, Users, Shield, Globe, Database,
  ChevronRight, ChevronDown,
  Image as ImageIcon, Check, X, RefreshCw,
  Download, Upload, Clock, Mail, Webhook,
  CreditCard, Copy, Eye, EyeOff,
  UserPlus, Edit2, Save, Info
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Separator } from "@/components/ui/separator"

interface User {
  id: string
  name: string | null
  email: string
  role: string
  image: string | null
}

interface SettingsContentProps {
  users: User[]
  initialTab?: string
}

// Modern Toggle Switch
function Toggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className={cn(
        "relative inline-flex h-6 w-11 items-center rounded-full transition-all duration-300 focus:outline-none shadow-inner",
        enabled ? "bg-[#17686F]" : "bg-slate-200"
      )}
    >
      <span className={cn(
        "inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition-transform duration-300",
        enabled ? "translate-x-6" : "translate-x-1"
      )} />
    </button>
  )
}

// Section Panel with premium feel
function SectionPanel({ title, children, icon: Icon }: { title: string; children: React.ReactNode; icon: any }) {
  return (
    <div className="mt-8 bg-white/80 backdrop-blur-xl rounded-[2.5rem] border border-white/20 shadow-[0_30px_60px_-15px_rgba(23,104,111,0.08)] overflow-hidden transition-all animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="px-10 py-8 border-b border-slate-50 bg-gradient-to-r from-[#F8F9FA]/50 to-transparent flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
          <Icon className="h-5 w-5" />
        </div>
        <h3 className="text-[14px] font-black uppercase tracking-[0.2em] text-[#1D3534]">{title} Registry</h3>
      </div>
      <div className="p-10">{children}</div>
    </div>
  )
}

// Setting Row refined
function SettingRow({ label, description, children }: { label: string; description?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-8 border-b border-slate-50/50 last:border-0 group">
      <div className="flex-1 min-w-0 pr-12">
        <p className="text-[15px] font-black text-[#1D3534] tracking-tight group-hover:text-[#17686F] transition-colors">{label}</p>
        {description && <p className="text-[11px] font-bold text-slate-400 mt-1.5 opacity-60 uppercase tracking-widest">{description}</p>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  )
}

export function SettingsContent({ users, initialTab }: SettingsContentProps) {
  const [activeSection, setActiveSection] = React.useState<string | null>(initialTab || null)

  React.useEffect(() => {
    if (initialTab) {
      setActiveSection(initialTab)
    }
  }, [initialTab])

  // Appearance state
  const [darkMode, setDarkMode] = React.useState(false)
  const [activeColor, setActiveColor] = React.useState("#17686F")
  const [activeFont, setActiveFont] = React.useState("Inter")

  const roles = ["ADMIN", "SALES", "PRODUCTION", "FINANCE"]
  const colors = ["#17686F", "#17686F", "#6366f1", "#f59e0b", "#ec4899", "#3b82f6"]
  const fonts = ["Inter", "Roboto", "Outfit", "Plus Jakarta Sans"]

  const [userRoles, setUserRoles] = React.useState<Record<string, string>>(
    Object.fromEntries(users.map(u => [u.id, u.role]))
  )

  const sections = [
    { id: "appearance", label: "Appearance", desc: "Theme & Branding Engine", icon: Palette, color: "text-[#17686F]", bg: "bg-emerald-50/50", accent: "bg-[#17686F]", items: ["Color Matrix", "Logo Engine", "Typeface Hub"] },
    { id: "notifications", label: "Alerts", desc: "Signal & Pulse Control", icon: Bell, color: "text-amber-500", bg: "bg-amber-50/50", accent: "bg-amber-500", items: ["Invoice Sat", "Order Pulse", "Procurer Alrt"] },
    { id: "users", label: "Authority", desc: "Role & Nodes Management", icon: Users, color: "text-indigo-500", bg: "bg-indigo-50/50", accent: "bg-indigo-500", items: ["User Registry", "Permission Mod", "Login Stream"] },
    { id: "security", label: "Encryption", desc: "Sentinel & Access Guard", icon: Shield, color: "text-rose-500", bg: "bg-rose-50/50", accent: "bg-rose-500", items: ["Sentinel 2FA", "Key Vault", "Audit Path"] },
    { id: "integrations", label: "Network", desc: "Cross-platform Matrix", icon: Globe, color: "text-violet-500", bg: "bg-violet-50/50", accent: "bg-violet-500", items: ["Mail Core", "Gate Connect", "Cloud Storage"] },
    { id: "database", label: "Infrastructure", desc: "Data Archival & Extract", icon: Database, color: "text-slate-500", bg: "bg-slate-50/50", accent: "bg-slate-500", items: ["Core Archive", "Export Link", "Backup Sync"] },
  ]

  const toggle = (section: string) => setActiveSection(prev => prev === section ? null : section)

  return (
    <div className="space-y-12 py-8 bg-[#FBFCFD]/50 min-h-screen px-1">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-1 w-8 bg-gradient-to-r from-[#17686F] to-emerald-400 rounded-full" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">Configuration Center</span>
          </div>
          <h1 className="text-5xl font-black text-[#1D3534] tracking-tighter leading-none">System Settings</h1>
          <p className="text-slate-400 font-medium text-[13px] max-w-lg">Manage ARC Systems' core identity, user permissions, and industrial infrastructure.</p>
        </div>
        
        <div className="flex items-center gap-5 bg-white px-8 py-5 rounded-[2rem] border border-slate-100 shadow-[0_10px_40px_-15px_rgba(0,0,0,0.05)] relative overflow-hidden group">
           <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-[#17686F] rounded-full my-auto h-1/3 group-hover:h-2/3 transition-all" />
           <div className="h-3 w-3 rounded-full bg-[#17686F] animate-pulse" />
           <div className="flex flex-col">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#17686F]/40 leading-none">System Node</span>
              <span className="text-[11px] font-black text-[#1D3534] mt-1.5 uppercase">Node Active // v2.4.RC</span>
           </div>
        </div>
      </div>

      {/* 3D-EFFECT CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {sections.map((section) => {
          const isActive = activeSection === section.id
          return (
            <div key={section.id} className="perspective-1000">
              <button
                onClick={() => toggle(section.id)}
                className={cn(
                  "w-full text-left p-10 rounded-[3rem] border bg-white transition-all duration-700 relative overflow-hidden group",
                  isActive 
                    ? "border-[#17686F] shadow-[0_40px_80px_-15px_rgba(23,104,111,0.15)] -translate-y-2" 
                    : "border-slate-50 hover:border-slate-200 hover:shadow-2xl hover:shadow-slate-200/50 hover:-translate-y-2"
                )}
                style={{
                  transformStyle: 'preserve-3d',
                }}
              >
                {/* Visual Accent */}
                <div className={cn("absolute -top-4 -right-4 w-32 h-32 blur-[50px] opacity-0 transition-opacity duration-700", isActive ? "opacity-20" : "group-hover:opacity-10", section.accent)} />
                
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-10">
                    <div className={cn(
                      "h-16 w-16 rounded-[1.5rem] flex items-center justify-center transition-all duration-700 shadow-sm",
                      section.bg, section.color, isActive && "scale-110 shadow-lg shadow-[#17686F]/10 border border-[#17686F]/10"
                    )}>
                      <section.icon className="h-7 w-7 transition-all group-hover:rotate-12" />
                    </div>
                    {isActive 
                      ? <ChevronDown className="h-6 w-6 text-[#17686F] animate-bounce" />
                      : <ChevronRight className="h-6 w-6 text-slate-100 group-hover:text-[#17686F] group-hover:translate-x-1 transition-all" />
                    }
                  </div>
                  
                  <div className="space-y-2 mb-8">
                    <h3 className={cn("text-2xl font-black tracking-tighter leading-none transition-colors", isActive ? "text-[#17686F]" : "text-[#1D3534]")}>
                      {section.label}
                    </h3>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 opacity-60">
                      {section.desc}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {section.items.map((item) => (
                      <div key={item} className="flex items-center gap-3">
                        <div className={cn("h-1 w-3 rounded-full transition-all", isActive ? "bg-[#17686F] w-5" : "bg-slate-100 w-3 group-hover:bg-[#17686F]/30")} />
                        <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-300 group-hover:text-slate-500 transition-colors">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>
                
                {/* Bottom Progress Indicator */}
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-50 overflow-hidden">
                  <div className={cn("h-full bg-[#17686F] transition-all duration-1000", isActive ? "w-full" : "w-0 group-hover:w-full")} />
                </div>
              </button>
            </div>
          )
        })}
      </div>

      {/* ACTIVE SECTION PANEL */}
      <div className="relative isolate px-0.5">
        {activeSection === "appearance" && (
          <SectionPanel title="Appearance Engine" icon={Palette}>
            <div className="space-y-2">
              <SettingRow label="Color Archetype" description="Primary identifier across all system nodes">
                <div className="flex items-center gap-4">
                  {colors.slice(1).map((c, i) => (
                    <button key={i} onClick={() => { setActiveColor(c); toast.success("System Schema Updated") }}
                      className={cn(
                        "h-10 w-10 rounded-2xl border-4 transition-all hover:scale-110",
                        activeColor === c ? "border-[#1D3534] shadow-xl" : "border-transparent shadow-sm"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </SettingRow>
              <SettingRow label="Typeface Grid" description="Typography set for legal and industrial outputs">
                <div className="flex gap-4">
                  {fonts.map(f => (
                    <button key={f} onClick={() => { setActiveFont(f); toast.success(`${f} font active`) }}
                      className={cn(
                        "px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest border-2 transition-all",
                        activeFont === f 
                          ? "bg-[#1D3534] text-white border-[#1D3534] shadow-lg" 
                          : "bg-white text-slate-400 border-slate-50 hover:border-[#17686F]"
                      )}>
                      {f}
                    </button>
                  ))}
                </div>
              </SettingRow>
              <SettingRow label="Luminance Density" description="Toggle dark-matter interface mode">
                <Toggle enabled={darkMode} onToggle={() => { setDarkMode(!darkMode); toast.success(darkMode ? "Mode: Day" : "Mode: Night") }} />
              </SettingRow>
              <div className="pt-12 flex justify-end">
                <Button className="h-16 px-12 rounded-3xl bg-gradient-to-r from-[#17686F] to-[#008F72] text-white text-[11px] font-black uppercase tracking-[0.2em] gap-6 border-0 shadow-2xl shadow-[#17686F]/30 hover:scale-[1.02] transition-all">
                  <Save className="h-5 w-5" /> Commit System Changes
                </Button>
              </div>
            </div>
          </SectionPanel>
        )}

        {activeSection === "users" && (
          <SectionPanel title="Authority Cluster" icon={Users}>
            <div className="flex items-center justify-between mb-12 bg-slate-50/50 p-6 rounded-[2rem] border border-slate-100">
               <div className="flex items-center gap-4">
                  <div className="h-2 w-2 rounded-full bg-[#17686F]" />
                  <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[#17686F]">{users.length} Active Nodes detected</p>
               </div>
               <Button className="rounded-2xl h-12 bg-[#1D3534] text-white text-[10px] font-black uppercase tracking-widest gap-3 px-8 hover:bg-[#17686F] transition-all">
                  <UserPlus className="h-4 w-4" /> Register New Node
               </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {users.map(user => (
                <div key={user.id} className="flex items-center gap-6 p-8 rounded-[2.5rem] border border-slate-50 bg-white group hover:shadow-[0_20px_40px_rgba(0,0,0,0.03)] transition-all">
                  <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-[#F8F9FA] to-white border border-slate-100 text-[#1D3534] flex items-center justify-center font-black text-sm shadow-sm group-hover:scale-110 transition-transform">
                    {(user.name || user.email).substring(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <p className="text-[15px] font-black text-[#1D3534] tracking-tight">{user.name || "Access Point"}</p>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest">{user.email}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge className={cn(
                      "text-[8px] font-black uppercase tracking-tighter px-3 py-1 rounded-lg",
                      userRoles[user.id] === "ADMIN" ? "bg-rose-50 text-rose-500" : "bg-emerald-50 text-emerald-500"
                    )}>
                      {userRoles[user.id]}
                    </Badge>
                    <button className="p-2 opacity-0 group-hover:opacity-100 text-slate-300 hover:text-[#17686F] transition-all">
                      <Edit2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </SectionPanel>
        )}

        {activeSection === "database" && (
          <SectionPanel title="Core Infrastructure" icon={Database}>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {["Clients", "Enquiries", "Quotations", "Orders", "Invoices", "Stock"].map(module => (
                <button key={module} onClick={() => toast.success(`Extraction of ${module} initiated`)}
                  className="flex flex-col p-10 rounded-[2.5rem] border border-slate-50 bg-white hover:border-[#17686F]/30 hover:shadow-2xl hover:shadow-slate-200/20 transition-all group relative overflow-hidden">
                  <div className="h-14 w-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-[#17686F] group-hover:text-white transition-all mb-6">
                    <Download className="h-6 w-6" />
                  </div>
                  <p className="text-[14px] font-black text-[#1D3534] uppercase tracking-widest leading-none mb-2">{module}</p>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest opacity-60">Export Registry</p>
                  <div className="absolute top-0 right-0 p-8 opacity-0 group-hover:opacity-100 transition-all">
                    <div className="h-2 w-2 rounded-full bg-[#17686F]" />
                  </div>
                </button>
              ))}
            </div>
          </SectionPanel>
        )}
      </div>

      {/* INDUSTRIAL FOOTER */}
      <div className="p-12 rounded-[3rem] bg-[#1D3534] text-white flex items-center gap-12 relative overflow-hidden group shadow-[0_40px_80px_rgba(29,53,52,0.2)] border border-white/5">
        <div className="absolute -right-10 -bottom-10 opacity-[0.03] scale-[4] text-[#17686F] group-hover:scale-[4.5] transition-transform duration-[3000ms]">
           <Shield className="h-32 w-32" />
        </div>
        
        <div className="h-24 w-24 rounded-[2rem] bg-gradient-to-br from-[#17686F] to-[#008F72] border border-white/10 flex items-center justify-center shrink-0 shadow-2xl relative">
          <div className="absolute inset-0 bg-black/10 rounded-[2rem] animate-pulse" />
          <Shield className="h-12 w-12 text-white relative z-10" />
        </div>
        
        <div className="relative z-10 flex-1 space-y-2">
          <div className="flex items-center gap-3">
             <div className="h-1 w-6 bg-[#17686F] rounded-full" />
             <p className="text-2xl font-black tracking-tighter">JAF ARC Core <span className="text-[#17686F] font-light">//</span> Industrial CRM v2.4</p>
          </div>
          <p className="text-[11px] font-black text-white/30 uppercase tracking-[0.4em] translate-x-9">Strategic Logistics & Manufacturing Node</p>
        </div>
        
        <div className="relative z-10 flex items-center gap-4 bg-white/5 backdrop-blur-md border border-white/10 px-8 py-4 rounded-2xl transition-all group-hover:bg-white/10">
           <div className="flex flex-col items-end mr-2">
              <span className="text-[9px] font-black uppercase tracking-widest text-white/30 leading-none">Status</span>
              <span className="text-[11px] font-black uppercase tracking-tight text-[#17686F] mt-1">Live Interface</span>
           </div>
           <div className="h-3 w-3 rounded-full bg-[#17686F] animate-pulse shadow-[0_0_20px_#17686F]" />
        </div>
      </div>
    </div>
  )
}
