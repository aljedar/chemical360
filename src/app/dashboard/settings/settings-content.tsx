"use client"

import * as React from "react"
import { Palette, Users, Globe, ChevronRight, ChevronDown, Upload, Save, Building2, Phone, Plus, Key, Trash2, Hash, ShieldCheck, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { updateSystemSetting, uploadCompanyLogo } from "@/app/actions/settings"
import { createUser, resetUserPassword, updateUserRole, deleteUser } from "@/app/actions/users"
import { updateSequenceConfig, createApprovalRule, deleteApprovalRule } from "@/app/actions/system-config"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

interface User {
  id: string
  name: string | null
  email: string
  role: string
}

interface Sequence {
  id: string
  key: string
  label: string
  prefix: string
  includeYear: boolean
  yearFormat: string | null
  padLength: number
  currentValue: number
  resetPeriod: string
}

interface Approval {
  id: string
  entityType: string
  amountThreshold: number
  requiredRole: string
}

interface Audit {
  id: string
  entityType: string
  entityId: string
  action: string
  userId: string | null
  userName: string | null
  createdAt: Date
}

interface SettingsContentProps {
  users: User[]
  initialSettings: Record<string, string>
  sequences: Sequence[]
  approvals: Approval[]
  auditLogs: Audit[]
  initialTab?: string
}

export function SettingsContent({ users, initialSettings, sequences, approvals, auditLogs, initialTab }: SettingsContentProps) {
  const [activeSection, setActiveSection] = React.useState<string | null>(initialTab || null)
  const [settings, setSettings] = React.useState(initialSettings)
  const [isSaving, setIsSaving] = React.useState(false)

  // Modals state
  const [isCreateUserOpen, setIsCreateUserOpen] = React.useState(false)
  const [isResetPasswordOpen, setIsResetPasswordOpen] = React.useState(false)
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null)

  const sections = [
    { id: "appearance", label: "Company Profile", desc: "Logo, Name & Phone", icon: Palette, color: "text-[#17686F]", bg: "bg-emerald-50/50", accent: "bg-[#17686F]" },
    { id: "bank", label: "Bank & PDFs", desc: "Bank Details & PDF Headers", icon: Globe, color: "text-violet-500", bg: "bg-violet-50/50", accent: "bg-violet-500" },
    { id: "users", label: "Authority", desc: "Role & Nodes Management", icon: Users, color: "text-indigo-500", bg: "bg-indigo-50/50", accent: "bg-indigo-500" },
    { id: "sequences", label: "Numbering", desc: "Sequence Formats", icon: Hash, color: "text-amber-500", bg: "bg-amber-50/50", accent: "bg-amber-500" },
    { id: "approvals", label: "Approvals", desc: "Multi-level Sign-offs", icon: ShieldCheck, color: "text-rose-500", bg: "bg-rose-50/50", accent: "bg-rose-500" },
    { id: "audit", label: "Audit Logs", desc: "System Tracking", icon: History, color: "text-sky-500", bg: "bg-sky-50/50", accent: "bg-sky-500" }
  ]

  const toggle = (section: string) => setActiveSection(prev => prev === section ? null : section)

  const handleSettingChange = (key: string, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value }))
  }

  const handleSaveSettings = async (keysToSave: string[]) => {
    setIsSaving(true)
    try {
      for (const key of keysToSave) {
        await updateSystemSetting(key, settings[key] || "")
      }
      toast.success("Settings saved successfully")
    } catch (e: any) {
      toast.error(e.message || "Failed to save settings")
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return
    const formData = new FormData()
    formData.append("logo", e.target.files[0])
    
    toast.loading("Uploading logo...")
    try {
      const res = await uploadCompanyLogo(formData)
      if (res.success) {
        handleSettingChange("company_logo_url", res.url)
        toast.dismiss()
        toast.success("Logo uploaded successfully")
      }
    } catch (err: any) {
      toast.dismiss()
      toast.error(err.message || "Upload failed")
    }
  }

  return (
    <div className="space-y-12 py-8 bg-[#FBFCFD]/50 min-h-screen px-1">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 mb-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-1 w-8 bg-gradient-to-r from-[#17686F] to-emerald-400 rounded-full" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">Configuration Center</span>
          </div>
          <h1 className="text-5xl font-black text-[#1D3534] tracking-tighter leading-none">System Settings</h1>
          <p className="text-slate-400 font-medium text-[13px] max-w-lg">Manage ARC Systems' core identity, user permissions, and industrial infrastructure.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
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
              >
                <div className={cn("absolute -top-4 -right-4 w-32 h-32 blur-[50px] opacity-0 transition-opacity duration-700", isActive ? "opacity-20" : "group-hover:opacity-10", section.accent)} />
                <div className="relative z-10">
                  <div className="flex justify-between items-start mb-10">
                    <div className={cn("h-16 w-16 rounded-[1.5rem] flex items-center justify-center transition-all duration-700 shadow-sm", section.bg, section.color, isActive && "scale-110 shadow-lg shadow-[#17686F]/10 border border-[#17686F]/10")}>
                      <section.icon className="h-7 w-7 transition-all group-hover:rotate-12" />
                    </div>
                    {isActive ? <ChevronDown className="h-6 w-6 text-[#17686F] animate-bounce" /> : <ChevronRight className="h-6 w-6 text-slate-100 group-hover:text-[#17686F] group-hover:translate-x-1 transition-all" />}
                  </div>
                  <div className="space-y-2 mb-8">
                    <h3 className={cn("text-2xl font-black tracking-tighter leading-none transition-colors", isActive ? "text-[#17686F]" : "text-[#1D3534]")}>
                      {section.label}
                    </h3>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 opacity-60">
                      {section.desc}
                    </p>
                  </div>
                </div>
                <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-slate-50 overflow-hidden">
                  <div className={cn("h-full bg-[#17686F] transition-all duration-1000", isActive ? "w-full" : "w-0 group-hover:w-full")} />
                </div>
              </button>
            </div>
          )
        })}
      </div>

      {activeSection === "appearance" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold mb-6">Company Profile</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <Label>Company Name</Label>
                <div className="relative mt-1">
                  <Building2 className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input 
                    value={settings["company_name"] || ""} 
                    onChange={e => handleSettingChange("company_name", e.target.value)}
                    className="pl-9"
                    placeholder="e.g. JSF Groups"
                  />
                </div>
              </div>
              <div>
                <Label>Phone Number</Label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                  <Input 
                    value={settings["company_phone"] || ""} 
                    onChange={e => handleSettingChange("company_phone", e.target.value)}
                    className="pl-9"
                    placeholder="e.g. +1 234 567 8900"
                  />
                </div>
              </div>
              <Button onClick={() => handleSaveSettings(["company_name", "company_phone"])} disabled={isSaving}>
                <Save className="mr-2 h-4 w-4" /> Save Profile
              </Button>
            </div>
            <div className="space-y-4">
              <Label>Company Logo</Label>
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center">
                {settings["company_logo_url"] ? (
                  <img src={settings["company_logo_url"]} alt="Logo" className="max-h-32 mb-4 object-contain" />
                ) : (
                  <Palette className="h-12 w-12 text-slate-300 mb-4" />
                )}
                <Input type="file" accept="image/*" className="hidden" id="logo-upload" onChange={handleLogoUpload} />
                <Label htmlFor="logo-upload" className="cursor-pointer">
                  <div className="bg-[#17686F] text-white px-4 py-2 rounded-md font-medium text-sm hover:bg-[#17686F]/90 transition-colors flex items-center">
                    <Upload className="mr-2 h-4 w-4" /> Upload New Logo
                  </div>
                </Label>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSection === "bank" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold mb-6">Bank Details & PDF Settings</h2>
          <div className="space-y-6">
            <div>
              <Label>Bank Details (Printed on Invoices)</Label>
              <Textarea 
                value={settings["bank_details"] || ""}
                onChange={e => handleSettingChange("bank_details", e.target.value)}
                rows={5}
                className="mt-1"
                placeholder="Bank Name: ...&#10;Account No: ..."
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <Label>Invoice Header Text</Label>
                <Textarea 
                  value={settings["invoice_header"] || ""}
                  onChange={e => handleSettingChange("invoice_header", e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Invoice Footer Text</Label>
                <Textarea 
                  value={settings["invoice_footer"] || ""}
                  onChange={e => handleSettingChange("invoice_footer", e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Quotation Header Text</Label>
                <Textarea 
                  value={settings["quotation_header"] || ""}
                  onChange={e => handleSettingChange("quotation_header", e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Quotation Footer Text</Label>
                <Textarea 
                  value={settings["quotation_footer"] || ""}
                  onChange={e => handleSettingChange("quotation_footer", e.target.value)}
                  rows={3}
                  className="mt-1"
                />
              </div>
            </div>
            <Button onClick={() => handleSaveSettings(["bank_details", "invoice_header", "invoice_footer", "quotation_header", "quotation_footer"])} disabled={isSaving}>
              <Save className="mr-2 h-4 w-4" /> Save Bank & PDF Settings
            </Button>
          </div>
        </div>
      )}

      {activeSection === "users" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">User Management</h2>
            <CreateUserDialog isOpen={isCreateUserOpen} onOpenChange={setIsCreateUserOpen} />
          </div>
          
          <div className="border rounded-xl overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <Select defaultValue={u.role} onValueChange={async (val) => {
                        try {
                          await updateUserRole(u.id, val)
                          toast.success("Role updated")
                        } catch(e:any){
                          toast.error(e.message)
                        }
                      }}>
                        <SelectTrigger className="w-32 h-8">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ADMIN">Admin</SelectItem>
                          <SelectItem value="SALES">Sales</SelectItem>
                          <SelectItem value="FINANCE">Finance</SelectItem>
                          <SelectItem value="PRODUCTION">Production</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button variant="outline" size="sm" onClick={() => {
                        setSelectedUser(u)
                        setIsResetPasswordOpen(true)
                      }}>
                        <Key className="h-4 w-4 mr-2" /> Reset
                      </Button>
                      <Button variant="destructive" size="sm" onClick={async () => {
                        if (confirm(`Are you sure you want to delete ${u.name}?`)) {
                          try {
                            await deleteUser(u.id)
                            toast.success("User deleted")
                          } catch(e:any) {
                            toast.error(e.message)
                          }
                        }
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <ResetPasswordDialog 
            isOpen={isResetPasswordOpen} 
            onOpenChange={setIsResetPasswordOpen} 
            user={selectedUser} 
          />
        </div>
      )}

      {activeSection === "sequences" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold mb-6">Numbering Sequences</h2>
          <div className="border rounded-xl overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Document Type</TableHead>
                  <TableHead>Prefix</TableHead>
                  <TableHead>Include Year</TableHead>
                  <TableHead>Pad Length</TableHead>
                  <TableHead className="text-right">Current Value</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sequences.map(s => (
                  <TableRow key={s.id}>
                    <TableCell className="font-medium">{s.label}</TableCell>
                    <TableCell>
                      <Input 
                        defaultValue={s.prefix} 
                        onBlur={async (e) => {
                          if (e.target.value !== s.prefix) {
                            try {
                              await updateSequenceConfig(s.id, { prefix: e.target.value })
                              toast.success("Prefix updated")
                            } catch(err:any) { toast.error(err.message) }
                          }
                        }}
                        className="h-8 w-32"
                      />
                    </TableCell>
                    <TableCell>
                      <Select defaultValue={s.includeYear ? "yes" : "no"} onValueChange={async (val) => {
                        try {
                          await updateSequenceConfig(s.id, { includeYear: val === "yes" })
                          toast.success("Updated year inclusion")
                        } catch(err:any) { toast.error(err.message) }
                      }}>
                        <SelectTrigger className="w-24 h-8"><SelectValue /></SelectTrigger>
                        <SelectContent><SelectItem value="yes">Yes</SelectItem><SelectItem value="no">No</SelectItem></SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Input 
                        type="number" 
                        defaultValue={s.padLength} 
                        onBlur={async (e) => {
                          const val = parseInt(e.target.value)
                          if (val !== s.padLength && val > 0) {
                            try {
                              await updateSequenceConfig(s.id, { padLength: val })
                              toast.success("Pad length updated")
                            } catch(err:any) { toast.error(err.message) }
                          }
                        }}
                        className="h-8 w-20"
                      />
                    </TableCell>
                    <TableCell className="text-right">{s.currentValue}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => toast.info("To modify currentValue, use database directly to avoid collisions.")}>Info</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeSection === "approvals" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-xl font-bold">Approval Workflows</h2>
            <Button onClick={() => {
              const rule = prompt("Enter new rule in format: ENTITY_TYPE,THRESHOLD,ROLE (e.g. PURCHASE_ORDER,5000,ADMIN)")
              if (rule) {
                const [entityType, amt, requiredRole] = rule.split(",")
                if (entityType && amt && requiredRole) {
                  createApprovalRule({ entityType: entityType.trim(), amountThreshold: parseFloat(amt), requiredRole: requiredRole.trim() })
                    .then(() => toast.success("Rule created"))
                    .catch(e => toast.error(e.message))
                } else {
                  toast.error("Invalid format")
                }
              }
            }} className="bg-[#17686F] hover:bg-[#17686F]/90 text-white"><Plus className="mr-2 h-4 w-4" /> Add Rule</Button>
          </div>
          <div className="border rounded-xl overflow-hidden">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead>Entity Type</TableHead>
                  <TableHead>Threshold Amount</TableHead>
                  <TableHead>Required Role</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvals.map(a => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.entityType}</TableCell>
                    <TableCell>${a.amountThreshold.toLocaleString()}</TableCell>
                    <TableCell>{a.requiredRole}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="destructive" size="sm" onClick={async () => {
                        try {
                          await deleteApprovalRule(a.id)
                          toast.success("Rule deleted")
                        } catch(e:any) { toast.error(e.message) }
                      }}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
                {approvals.length === 0 && (
                  <TableRow><TableCell colSpan={4} className="text-center text-slate-500 py-8">No approval rules configured.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {activeSection === "audit" && (
        <div className="bg-white rounded-[2rem] p-8 border border-slate-100 shadow-sm animate-in fade-in slide-in-from-bottom-4">
          <h2 className="text-xl font-bold mb-6">Audit Logs (Last 100)</h2>
          <div className="border rounded-xl overflow-hidden max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader className="bg-slate-50 sticky top-0">
                <TableRow>
                  <TableHead>Timestamp</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>Entity ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {auditLogs.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap text-slate-500 text-xs">{new Date(log.createdAt).toLocaleString()}</TableCell>
                    <TableCell className="font-medium">{log.userName || log.userId || "System"}</TableCell>
                    <TableCell>
                      <span className={cn("px-2 py-1 rounded text-xs font-medium", 
                        log.action.includes("CREATE") ? "bg-emerald-100 text-emerald-700" :
                        log.action.includes("UPDATE") || log.action.includes("APPROVE") ? "bg-blue-100 text-blue-700" :
                        log.action.includes("DELETE") ? "bg-rose-100 text-rose-700" : "bg-slate-100 text-slate-700"
                      )}>{log.action}</span>
                    </TableCell>
                    <TableCell>{log.entityType}</TableCell>
                    <TableCell className="text-xs font-mono">{log.entityId}</TableCell>
                  </TableRow>
                ))}
                {auditLogs.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-slate-500 py-8">No audit logs found.</TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

    </div>
  )
}

function CreateUserDialog({ isOpen, onOpenChange }: { isOpen: boolean, onOpenChange: (open: boolean) => void }) {
  const [loading, setLoading] = React.useState(false)
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    try {
      await createUser({
        name: fd.get("name") as string,
        email: fd.get("email") as string,
        role: fd.get("role") as string,
        rawPassword: fd.get("password") as string
      })
      toast.success("User created successfully")
      onOpenChange(false)
    } catch(e:any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button className="bg-[#17686F] hover:bg-[#17686F]/90 text-white">
          <Plus className="mr-2 h-4 w-4" /> Create User
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input name="name" required placeholder="John Doe" />
          </div>
          <div className="space-y-2">
            <Label>Email</Label>
            <Input name="email" type="email" required placeholder="john@jsfgroups.com" />
          </div>
          <div className="space-y-2">
            <Label>Password</Label>
            <Input name="password" type="password" required placeholder="Enter default password" />
          </div>
          <div className="space-y-2">
            <Label>Role</Label>
            <Select name="role" defaultValue="SALES">
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="SALES">Sales</SelectItem>
                <SelectItem value="FINANCE">Finance</SelectItem>
                <SelectItem value="PRODUCTION">Production</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>{loading ? "Creating..." : "Create User"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ResetPasswordDialog({ isOpen, onOpenChange, user }: { isOpen: boolean, onOpenChange: (open: boolean) => void, user: User | null }) {
  const [loading, setLoading] = React.useState(false)
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!user) return
    setLoading(true)
    const fd = new FormData(e.currentTarget)
    try {
      await resetUserPassword(user.id, fd.get("password") as string)
      toast.success(`Password reset for ${user.name}`)
      onOpenChange(false)
    } catch(e:any) {
      toast.error(e.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reset Password for {user?.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>New Password</Label>
            <Input name="password" type="password" required placeholder="Enter new password" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>{loading ? "Resetting..." : "Reset Password"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
