"use client"

import * as React from "react"
import { generateUniqueShortcode } from "@/lib/shortcode"
import { Plus, Eye, Search, Building2, TrendingUp, Calendar, Hash, ShieldCheck, Edit3, Trash2 } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { format } from "date-fns"
import { getFlagUrl } from "@/lib/countries"
import { EditClientDialog } from "./edit-client-dialog"
import { ConvertLeadDialog } from "./convert-lead-dialog"
import { deleteClient } from "@/app/actions/client"
import { toast } from "sonner"

interface Client {
  id: string
  name: string
  clientCode?: string | null
  trn?: string | null
  country?: string | null
  category?: string | null
  email?: string | null
  phone?: string | null
  website?: string | null
  revenue?: number
  address?: string | null
  createdAt: Date
}

interface ClientsTableProps {
  clients: Client[]
}

import { PageHeader } from "../layout/page-header"

export function ClientsTable({ clients }: ClientsTableProps) {
  const [search, setSearch] = React.useState("")
  const [deletingId, setDeletingId] = React.useState<string | null>(null)

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This cannot be undone.`)) return
    
    setDeletingId(id)
    try {
      const result = await deleteClient(id)
      if (result.success) {
        toast.success(`${name} deleted successfully`)
      } else {
        toast.error(result.message || "Failed to delete client")
      }
    } catch (error) {
      console.error("Delete client error:", error)
      toast.error("A system error occurred during deletion")
    } finally {
      setDeletingId(null)
    }
  }

  const clientShortcodes = React.useMemo(() => {
    const sorted = [...clients].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const taken = new Set<string>();
    const mapping = new Map<string, string>();
    for (const c of sorted) {
      const code = generateUniqueShortcode(c.name, taken);
      taken.add(code);
      mapping.set(c.id, code);
    }
    return mapping;
  }, [clients]);

  const filtered = clients.filter(c => {
    const searchLower = search.toLowerCase()
    const nameMatch = c.name.toLowerCase().includes(searchLower)
    const codeMatch = (c.clientCode || "").toLowerCase().includes(searchLower)
    const trnMatch = (c.trn || "").toLowerCase().includes(searchLower)
    const categoryMatch = (c.category || "").toLowerCase().includes(searchLower)
    
    const shortCode = clientShortcodes.get(c.id) || ""
    const shortCodeMatch = shortCode.toLowerCase().includes(searchLower);

    return nameMatch || codeMatch || trnMatch || categoryMatch || shortCodeMatch
  })

  return (
    <div className="space-y-6 py-4 px-10">
      <PageHeader 
        tagline="Partner & Client Ecosystem"
        title="Relationship Directory"
        description="Comprehensive management of enterprise partners and key stakeholders."
        icon={Building2}
      >
        <div className="flex items-center gap-4">
           <ConvertLeadDialog />
           <Link href="/dashboard/clients/new">
             <div className="rounded-2xl h-12 bg-gradient-to-r from-[#17686F] to-[#008F72] hover:from-[#008F72] hover:to-[#17686F] shadow-xl shadow-[#17686F]/20 text-white font-bold text-xs px-8 flex items-center gap-3 cursor-pointer transition-all active:scale-95 group">
               <Plus className="h-5 w-5 group-hover:rotate-90 transition-transform" /> Add Client
             </div>
           </Link>
        </div>
      </PageHeader>

      {/* SEARCH BAR */}
      <div className="w-full max-w-md relative group">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-[#17686F] transition-colors" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search companies, IDs or TRN..."
          className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus:outline-none focus:ring-4 focus:ring-[#17686F]/5 focus:border-[#17686F]/40 transition-all shadow-sm"
        />
      </div>

      {/* TABLE CONTAINER */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse">
          <colgroup>
            <col className="w-[24%]" />
            <col className="w-[14%]" />
            <col className="w-[16%]" />
            <col className="w-[15%]" />
            <col className="w-[12%]" />
            <col className="w-[9%]" />
            <col className="w-[10%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-slate-50">
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16 pl-10">Company & ID</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Country</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">TRN / Tax ID</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Industry</th>
              <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Revenue</th>
              <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16">Ops</th>
              <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-[#636E72] h-16 pr-10">Added</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((client) => (
              <tr key={client.id} className="group hover:bg-[#F8F9FA] transition-colors h-24 border-b border-slate-50 last:border-0 -none">
                <td className="pl-10">
                  <div className="flex items-center gap-4 py-4">
                    <div className="h-10 w-10 shrink-0 rounded-xl bg-[#17686F] flex items-center justify-center text-white font-black text-xs shadow-md shadow-[#17686F]/20 group-hover:scale-105 transition-transform">
                      {client.name.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-[14px] text-[#1D3534] tracking-tight leading-tight break-words">{client.name}</span>
                      <span className="flex items-center gap-1.5 mt-1">
                        <Hash className="h-3 w-3 text-[#17686F]" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-[#17686F]">
                          ID: {clientShortcodes.get(client.id) || "PENDING"}
                        </span>
                      </span>
                    </div>
                  </div>
                </td>

                {/* COUNTRY */}
                <td>
                  <div className="flex items-center gap-3 text-slate-600">
                    <div className="w-8 h-6 flex-shrink-0 rounded-sm overflow-hidden border border-slate-100 shadow-sm transition-transform duration-300">
                      <img 
                        src={getFlagUrl(client.country || "")} 
                        alt={client.country || ""} 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[11px] font-semibold group-hover:text-[#17686F] transition-colors leading-tight" title={client.country || "Not set"}>
                      {client.country || "—"}
                    </span>
                  </div>
                </td>

                {/* TRN */}
                <td>
                  <div className="flex items-center gap-2 text-slate-500 bg-slate-50 py-1.5 px-3 rounded-lg border border-slate-100/50 w-fit">
                    <ShieldCheck className="h-4 w-4 text-[#17686F] shrink-0" />
                    <span className="text-[11px] font-bold tracking-wider">{client.trn || "—"}</span>
                  </div>
                </td>

                {/* INDUSTRY */}
                <td>
                  <div className="flex items-center gap-2 text-slate-800">
                    <Building2 className="h-4 w-4 text-[#17686F]" />
                    <span className="text-[12px] font-semibold">{client.category || "General"}</span>
                  </div>
                </td>

                {/* REVENUE */}
                <td>
                  <div className="flex items-center gap-2 text-[#17686F]">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-[12px] font-black tracking-tight uppercase">
                      AED {(client.revenue || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </td>

                {/* ACTIONS */}
                <td className="text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Link href={`/dashboard/clients/${client.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </Link>
                    <EditClientDialog 
                      client={{
                        id: client.id,
                        name: client.name,
                        clientCode: client.clientCode ?? null,
                        trn: client.trn ?? null,
                        email: client.email ?? null,
                        phone: client.phone ?? null,
                        website: client.website ?? null,
                        country: client.country ?? null,
                        category: client.category ?? null,
                        address: client.address ?? null
                      }}
                      customTrigger={
                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg text-slate-400 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                          <Edit3 className="h-4 w-4" />
                        </Button>
                      }
                    />
                    <Button 
                      onClick={() => !deletingId && handleDelete(client.id, client.name)}
                      disabled={deletingId === client.id}
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 transition-all disabled:opacity-50"
                    >
                      {deletingId === client.id ? (
                        <div className="h-3 w-3 border-2 border-rose-500 border-t-transparent animate-spin rounded-full" />
                      ) : (
                        <Trash2 className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </td>

                {/* ADDED */}
                <td className="pr-10 text-right">
                  <div className="flex items-center justify-end gap-2 text-[#636E72] whitespace-nowrap">
                    <Calendar className="h-3 w-3 opacity-40" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">{format(new Date(client.createdAt), 'MMM d, yy')}</span>
                  </div>
                </td>
              </tr>
            ))}
            
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="py-24 text-center">
                  <p className="text-slate-300 font-black uppercase tracking-widest text-[10px]">Zero matching records found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
        </div>
      </div>
    </div>
  )
}
