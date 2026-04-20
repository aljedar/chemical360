"use client"

import * as React from "react"
import { UserPlus2, X, Search, Building2, User, ArrowRight, Loader2, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getLeadContacts, convertLeadToClient } from "@/app/actions/contact"
import { toast } from "sonner"
import { useRouter } from "next/navigation"

interface Lead {
  id: string
  name: string
  companyName: string | null
  email: string | null
  phone: string | null
  designation: string | null
}

export function ConvertLeadDialog() {
  const router = useRouter()
  const [open, setOpen] = React.useState(false)
  const [leads, setLeads] = React.useState<Lead[]>([])
  const [loading, setLoading] = React.useState(false)
  const [converting, setConverting] = React.useState<string | null>(null)
  const [search, setSearch] = React.useState("")

  // Fetch leads when dialog opens
  const openDialog = async () => {
    setOpen(true)
    setLoading(true)
    setSearch("")
    const result = await getLeadContacts()
    setLeads((result.leads as Lead[]) || [])
    setLoading(false)
  }

  const handleConvert = async (lead: Lead) => {
    setConverting(lead.id)
    const result = await convertLeadToClient(lead.id)
    setConverting(null)

    if (result.success) {
      toast.success(`"${result.client.name}" has been added to the Client Registry!`)
      // Remove the converted lead from the list
      setLeads(prev => prev.filter(l => l.id !== lead.id))
      router.refresh()
      // Auto-close if no more leads
      if (leads.length <= 1) setTimeout(() => setOpen(false), 800)
    } else {
      toast.error(result.message || "Conversion failed. Please try again.")
    }
  }

  const filtered = leads.filter(l =>
    (l.companyName || "").toLowerCase().includes(search.toLowerCase()) ||
    l.name.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <>
      {/* Trigger Button */}
      <Button
        onClick={openDialog}
        variant="outline"
        className="rounded-xl h-12 border-2 border-[#17686F]/30 text-[#17686F] hover:bg-[#17686F] hover:text-white hover:border-[#17686F] font-bold uppercase tracking-widest text-[11px] px-6 gap-3 transition-all duration-200 shadow-sm"
      >
        <UserPlus2 className="h-4 w-4" />
        Add from Contacts
      </Button>

      {/* Backdrop + Modal */}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-[#1D3534]/40 backdrop-blur-sm"
            onClick={() => setOpen(false)}
          />

          {/* Dialog Card */}
          <div className="relative z-10 w-full max-w-lg bg-white rounded-[2rem] shadow-2xl shadow-[#17686F]/10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-8 pt-8 pb-6 border-b border-slate-50">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-1">
                    <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#17686F] to-[#008F72] flex items-center justify-center shadow-md shadow-[#17686F]/20">
                      <UserPlus2 className="h-5 w-5 text-white" />
                    </div>
                    <h2 className="text-xl font-black text-[#1D3534] tracking-tight">Convert Lead to Client</h2>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest ml-[52px]">
                    Select a lead to promote to the Client Registry
                  </p>
                </div>
                <button
                  onClick={() => setOpen(false)}
                  className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-slate-500 hover:bg-slate-50 transition-all"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Search */}
              <div className="mt-5 relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-[#17686F] transition-colors" />
                <input
                  type="text"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search by company or contact name..."
                  className="w-full pl-11 pr-4 py-3 bg-[#F8F9FA] border border-slate-100 rounded-xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/30 transition-all"
                  autoFocus
                />
              </div>
            </div>

            {/* Lead List */}
            <div className="max-h-[380px] overflow-y-auto">
              {loading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="h-6 w-6 text-[#17686F] animate-spin" />
                  <p className="text-[11px] font-black uppercase tracking-widest text-slate-300">Loading leads...</p>
                </div>
              ) : filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <CheckCircle2 className="h-8 w-8 text-slate-200" />
                  <p className="text-[11px] font-black uppercase tracking-widest text-slate-300">
                    {leads.length === 0 ? "No leads in contacts" : "No matches found"}
                  </p>
                  {leads.length === 0 && (
                    <p className="text-[10px] text-slate-300 text-center max-w-[200px]">
                      Add contacts as &quot;New Lead&quot; from the Contacts module first.
                    </p>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-slate-50 px-3 py-3">
                  {filtered.map(lead => (
                    <li key={lead.id} className="group flex items-center gap-4 px-4 py-4 rounded-2xl hover:bg-[#F8F9FA] transition-colors">
                      {/* Company Avatar */}
                      <div className="h-11 w-11 shrink-0 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-emerald-500" />
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-[14px] text-[#1D3534] truncate leading-tight">
                          {lead.companyName || lead.name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <User className="h-3 w-3 text-slate-300" />
                          <span className="text-[11px] text-slate-400 font-medium">{lead.name}</span>
                          {lead.designation && (
                            <>
                              <span className="text-slate-200">·</span>
                              <span className="text-[11px] text-slate-300">{lead.designation}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* LEAD badge */}
                      <div className="shrink-0 px-2.5 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-black tracking-widest uppercase border border-emerald-100">
                        LEAD
                      </div>

                      {/* Convert Button */}
                      <button
                        onClick={() => handleConvert(lead)}
                        disabled={converting === lead.id}
                        className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#17686F] text-white text-[10px] font-black uppercase tracking-widest hover:bg-[#008F72] disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md shadow-[#17686F]/20 hover:shadow-lg hover:shadow-[#17686F]/30 hover:-translate-y-0.5"
                      >
                        {converting === lead.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            Add
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Footer */}
            <div className="px-8 py-5 border-t border-slate-50 bg-[#F8F9FA]/50">
              <p className="text-[10px] text-slate-300 font-semibold text-center uppercase tracking-widest">
                {filtered.length} lead{filtered.length !== 1 ? "s" : ""} available for conversion
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
