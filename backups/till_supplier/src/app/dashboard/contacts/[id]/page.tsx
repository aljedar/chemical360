/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Edit3, Mail, Phone, Building2, User, Briefcase } from "lucide-react"

export default async function ContactDetailPage({ params }: { params: { id: string } }) {
  const contact = await (prisma as any).contact.findUnique({
    where: { id: params.id },
    include: {
      client: {
        select: { id: true, name: true, clientCode: true }
      }
    }
  })

  if (!contact) notFound()

  return (
    <div className="max-w-3xl mx-auto py-10 space-y-8">
      {/* BACK */}
      <Link href="/dashboard/contacts">
        <Button variant="ghost" className="gap-2 text-slate-400 hover:text-[#17686F] font-bold text-xs uppercase tracking-widest px-0">
          <ArrowLeft className="h-4 w-4" /> Back to Contacts
        </Button>
      </Link>

      {/* CARD */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl overflow-hidden">
        {/* TOP ACCENT */}
        <div className="h-1 bg-gradient-to-r from-[#17686F] to-emerald-400" />
        
        <div className="p-10 space-y-8">
          {/* HEADER */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-5">
              <div className="h-16 w-16 rounded-2xl bg-[#17686F] flex items-center justify-center text-white shadow-lg shadow-[#17686F]/25">
                <User className="h-8 w-8" />
              </div>
              <div>
                <h1 className="text-2xl font-black text-[#1D3534] tracking-tight">{contact.name}</h1>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#17686F]/60 mt-1">
                  {contact.designation || "No Title"}
                </p>
                <div className={`mt-2 inline-flex items-center px-3 py-1 rounded-full text-[9px] font-black tracking-widest uppercase border shadow-sm ${
                  contact.type === "CLIENT" 
                    ? "bg-blue-50 text-blue-600 border-blue-100" 
                    : "bg-emerald-50 text-emerald-600 border-emerald-100"
                }`}>
                  {contact.type || "LEAD"}
                </div>
              </div>
            </div>
            <Link href={`/dashboard/contacts/${contact.id}/edit`}>
              <Button className="gap-2 rounded-xl h-11 bg-[#17686F] hover:bg-[#17686F]/90 text-white font-bold text-[11px] uppercase tracking-widest shadow-lg shadow-[#17686F]/20 border-0">
                <Edit3 className="h-4 w-4" /> Edit Contact
              </Button>
            </Link>
          </div>

          {/* DETAILS GRID */}
          <div className="grid grid-cols-2 gap-6">
            {/* Email */}
            <div className="bg-[#F8F9FA] rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center text-[#17686F] shadow-sm">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Email</p>
                <p className="text-sm font-bold text-[#1D3534]">{contact.email || "—"}</p>
              </div>
            </div>
            {/* Phone */}
            <div className="bg-[#F8F9FA] rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center text-[#17686F] shadow-sm">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Phone</p>
                <p className="text-sm font-bold text-[#1D3534]">{contact.phone || "—"}</p>
              </div>
            </div>
            {/* Company */}
            <div className="bg-[#F8F9FA] rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center text-[#17686F] shadow-sm">
                <Building2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Company</p>
                <p className="text-sm font-bold text-[#1D3534]">
                  {contact.client?.name || contact.companyName || "—"}
                </p>
                {contact.client && (
                  <Link href={`/dashboard/clients/${contact.client.id}`} className="text-[10px] text-[#17686F] font-bold hover:underline">
                    View Client →
                  </Link>
                )}
              </div>
            </div>
            {/* Designation */}
            <div className="bg-[#F8F9FA] rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-xl bg-white flex items-center justify-center text-[#17686F] shadow-sm">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">Designation</p>
                <p className="text-sm font-bold text-[#1D3534]">{contact.designation || "—"}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
