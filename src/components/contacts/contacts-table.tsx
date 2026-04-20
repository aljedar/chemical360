"use client"

import * as React from "react"
import { Plus, Search, Mail, Phone, Building2, User, Eye, Edit3, Trash2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { formatPhone } from "@/lib/utils"
import { deleteContact } from "@/app/actions/contact"
import { toast } from "sonner"

interface Contact {
  id: string
  name: string
  email?: string | null
  phone?: string | null
  designation?: string | null
  type?: string | null
  companyName?: string | null
  client?: {
    name: string
    clientCode?: string | null
  } | null
}

interface ContactsTableProps {
  contacts: Contact[]
}

import { PageHeader } from "../layout/page-header"

export function ContactsTable({ contacts }: ContactsTableProps) {
  const [search, setSearch] = React.useState("")
  const [activeFilter, setActiveFilter] = React.useState<"ALL" | "CLIENT" | "LEAD">("ALL")
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return
    
    setDeletingId(id)
    try {
      const result = await deleteContact(id)
      if (result.success) {
        toast.success("Contact deleted successfully")
      } else {
        toast.error(result.message || "Failed to delete contact")
      }
    } catch (error) {
      console.error("Delete contact error:", error)
      toast.error("A system error occurred during deletion")
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = contacts.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      (c.client?.name || c.companyName || "").toLowerCase().includes(search.toLowerCase()) ||
      (c.designation || "").toLowerCase().includes(search.toLowerCase())
    
    const matchesStatus = activeFilter === "ALL" || c.type === activeFilter
    
    return matchesSearch && matchesStatus
  })

  const FilterButton = ({ filter, label }: { filter: "ALL" | "CLIENT" | "LEAD", label: string }) => (
    <button
      onClick={() => setActiveFilter(filter)}
      className={`px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-[0.15em] transition-all duration-300 ${
        activeFilter === filter 
          ? "bg-[#17686F] text-white shadow-lg shadow-[#17686F]/20" 
          : "text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5"
      }`}
    >
      {label}
    </button>
  )

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Stakeholder Directory"
        title="Contact Registry"
        description="Master database of individual technical and commercial representatives."
      >
        <Link href="/dashboard/contacts/new">
          <div className="rounded-2xl h-14 bg-gradient-to-br from-[#17686F] to-[#07292A] hover:shadow-xl hover:shadow-[#17686F]/20 text-white font-bold uppercase tracking-[0.2em] text-[10px] px-10 flex items-center gap-4 cursor-pointer transition-all active:scale-95 group">
            <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Contact
          </div>
        </Link>
      </PageHeader>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="w-full max-w-md relative group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-[#17686F] transition-colors" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people or companies..."
            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/40 transition-all shadow-sm"
          />
        </div>

        <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-100 rounded-2xl shadow-sm">
          <FilterButton filter="ALL" label="ALL" />
          <FilterButton filter="CLIENT" label="CLIENTS" />
          <FilterButton filter="LEAD" label="NEW LEADS" />
        </div>
      </div>

      {/* TABLE */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <table className="w-full table-fixed border-collapse">
          <colgroup>
            <col className="w-[25%]" />
            <col className="w-[18%]" />
            <col className="w-[10%]" />
            <col className="w-[20%]" />
            <col className="w-[15%]" />
            <col className="w-[12%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-50 bg-[#F8F9FA]/50">
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16 pl-10">Name & Designation</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Company</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Status</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Email</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Phone</th>
              <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16 pr-10">Ops</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((contact) => (
              <tr key={contact.id} className="group hover:bg-[#F8F9FA] transition-colors h-24 border-b border-slate-50 last:border-0">
                <td className="pl-10">
                  <div className="flex items-center gap-4 py-4">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center text-[#1D3534] font-black text-xs group-hover:bg-[#17686F] group-hover:text-white transition-all">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-[14px] text-[#1D3534] tracking-tight leading-tight transition-colors group-hover:text-[#17686F]">{contact.name}</span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mt-1">{contact.designation || "No Title"}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-2 text-slate-600">
                    <Building2 className="h-4 w-4 text-[#17686F] opacity-40" />
                    <span className="text-[13px] font-semibold truncate text-[#1D3534]/70" title={contact.client?.name || contact.companyName || ""}>
                      {contact.client?.name || contact.companyName || "—"}
                    </span>
                  </div>
                </td>
                <td>
                  {contact.type === "CLIENT" ? (
                    <div className="inline-flex items-center px-3 py-1 bg-blue-50 text-blue-600 rounded-full text-[9px] font-black tracking-widest uppercase border border-blue-100 shadow-sm animate-in fade-in zoom-in duration-300">
                      CLIENT
                    </div>
                  ) : (
                    <div className="inline-flex items-center px-3 py-1 bg-emerald-50 text-emerald-600 rounded-full text-[9px] font-black tracking-widest uppercase border border-emerald-100 shadow-sm animate-in fade-in zoom-in duration-300">
                      LEAD
                    </div>
                  )}
                </td>
                <td>
                  <div className="flex items-center gap-2 text-[#636E72]">
                    <Mail className="h-4 w-4 opacity-40 shrink-0" />
                    <span className="text-[13px] font-medium truncate">{contact.email || "—"}</span>
                  </div>
                </td>
                <td>
                  <div className="flex items-center gap-2 text-[#636E72]">
                    <Phone className="h-4 w-4 opacity-40 shrink-0" />
                    <span className="text-[13px] font-medium tabular-nums">{formatPhone(contact.phone)}</span>
                  </div>
                </td>
                <td className="pr-10 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/contacts/${contact.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Link href={`/dashboard/contacts/${contact.id}/edit`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                        <Edit3 className="h-4 w-4" />
                      </Button>
                    </Link>
                    <Button 
                      onClick={() => !deletingId && handleDelete(contact.id, contact.name)} 
                      disabled={deletingId === contact.id}
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all disabled:opacity-50"
                    >
                      {deletingId === contact.id ? (
                        <div className="h-3 w-3 border-2 border-rose-500 border-t-transparent animate-spin rounded-full" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
            
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-24 text-center">
                  <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">No matches in &quot;{activeFilter}&quot; registry</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
