/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { ArrowLeft, History, ExternalLink, ShieldCheck, Globe, Hash, Landmark } from "lucide-react"
import Link from "next/link"
import { NewEnquiryDialog } from "@/components/enquiries/new-enquiry-dialog"
import { EditClientDialog } from "@/components/clients/edit-client-dialog"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function ClientDetailPage({ params }: { params: { id: string } }) {
  const client = await prisma.client.findUnique({
    where: { id: params.id },
    include: {
      enquiries: {
        orderBy: { createdAt: 'desc' }
      }
    }
  })

  if (!client) {
    notFound()
  }

  // Fetch list for dialogs – using simple select to avoid schema issues
  const clientsList = await prisma.client.findMany({
    select: { id: true, name: true }
  })

  return (
    <div className="space-y-10 py-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/clients" className="h-12 w-12 flex items-center justify-center bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-[#17686F] transition-colors" />
          </Link>
          <div className="space-y-1">
            <div className="flex items-center gap-3">
               <h1 className="text-3xl font-black tracking-tighter text-[#1D3534]">
                  {client.name}
               </h1>
               <Badge className="bg-[#17686F]/10 text-[#17686F] hover:bg-[#17686F]/20 border-0 rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-widest">
                  {client.category || "General Partner"}
               </Badge>
            </div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em]">
               Client ID: <span className="text-slate-600 ml-1">{client.clientCode || "PENDING"}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-3">
           <EditClientDialog client={client as any} />
           <NewEnquiryDialog clients={clientsList} />
        </div>
      </div>

      <div className="grid gap-8 md:grid-cols-3">
        {/* SIDEBAR INFO */}
        <div className="md:col-span-1 space-y-8">
          <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-6 px-8">
              <CardTitle className="text-[10px] font-black uppercase tracking-[0.35em] text-slate-400 flex items-center gap-3">
                 <ShieldCheck className="h-4 w-4 text-[#17686F]" /> Corporate Metadata
              </CardTitle>
            </CardHeader>
            <CardContent className="p-8 space-y-8">
               <div className="space-y-6">
                  <div className="flex items-start gap-4">
                     <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                        <Landmark className="h-5 w-5 text-slate-400" />
                     </div>
                     <div className="space-y-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Tax Registration (TRN)</p>
                        <p className="text-[15px] font-bold text-[#1D3534] tracking-tight">{client.trn || "NOT REGISTERED"}</p>
                     </div>
                  </div>

                  <div className="flex items-start gap-4">
                     <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                        <Globe className="h-5 w-5 text-slate-400" />
                     </div>
                     <div className="space-y-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Base of Operations</p>
                        <p className="text-[14px] font-bold text-[#1D3534] tracking-tight">{client.country || "United Arab Emirates"}</p>
                     </div>
                  </div>

                  <div className="flex items-start gap-4">
                     <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                        <Hash className="h-5 w-5 text-slate-400" />
                     </div>
                     <div className="space-y-1">
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Internal System Node</p>
                        <p className="text-[12px] font-bold text-slate-500 uppercase">{client.id}</p>
                     </div>
                  </div>
               </div>

               <div className="pt-4 border-t border-slate-50 space-y-4">
                  <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Digital Footprint</p>
                  <div className="space-y-3">
                     <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-500">Official Website</span>
                        <span className="text-[11px] font-bold text-[#17686F] underline decoration-[#17686F]/30">{client.website || "N/A"}</span>
                     </div>
                     <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-500">Corporate Email</span>
                        <span className="text-[11px] font-bold text-[#1D3534]">{client.email || "N/A"}</span>
                     </div>
                     <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-slate-500">Phone Number</span>
                        <span className="text-[11px] font-bold text-[#1D3534]">{client.phone || "N/A"}</span>
                     </div>
                     <div className="flex items-start justify-between">
                        <span className="text-[11px] font-medium text-slate-500 min-w-max">Registered Address</span>
                        <span className="text-[11px] font-bold text-[#1D3534] text-right ml-4">{client.address || "N/A"}</span>
                     </div>
                  </div>
               </div>

               <div className="p-6 bg-[#1D3534] rounded-[1.5rem] text-white shadow-lg shadow-[#1D3534]/10 relative overflow-hidden group">
                  <div className="absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-white/5 to-transparent skew-x-12 translate-x-12 group-hover:translate-x-0 transition-transform duration-700" />
                  <label className="text-[8px] font-black text-[#17686F] uppercase tracking-[0.4em] block mb-2">Registration Stamp</label>
                  <p className="text-[13px] font-bold tracking-tight text-white">
                    {new Date(client.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).toUpperCase()}
                  </p>
               </div>
            </CardContent>
          </Card>
        </div>

        {/* MAIN HISTORY TABLE */}
        <div className="md:col-span-2 space-y-8">
          <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-8 px-10 flex flex-row items-center justify-between">
               <div className="space-y-1">
                  <CardTitle className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-400 flex items-center gap-4">
                     <History className="h-4 w-4 text-[#17686F]" /> Interaction Pipeline
                  </CardTitle>
               </div>
               <Badge className="rounded-xl bg-[#1D3534] border-none text-white text-[9px] font-black tracking-widest px-4 py-2 uppercase shadow-lg shadow-[#1D3534]/20">
                  {client.enquiries.length} REGISTERED NODES
               </Badge>
            </CardHeader>
            <CardContent className="p-0">
               <Table>
                  <TableHeader className="bg-slate-50/20 border-b border-slate-50">
                     <TableRow className="hover:bg-transparent border-0 h-16">
                        <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16 pl-10">Enquiry Protocol</TableHead>
                        <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16">Status</TableHead>
                        <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-[0.2em] h-16">Timestamp</TableHead>
                        <TableHead className="text-right pr-10 h-16 text-slate-400 font-black uppercase text-[9px] tracking-[0.2em]">Audit</TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {client.enquiries.map((enq) => (
                        <TableRow key={enq.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                           <TableCell className="pl-10 py-4">
                              <div className="flex items-center gap-3">
                                 <div className="h-8 w-8 rounded-lg bg-[#17686F]/5 flex items-center justify-center text-[#17686F] font-black text-[10px] group-hover:scale-110 transition-transform">
                                    {enq.status.substring(0, 1)}
                                 </div>
                                 <span className="text-[13px] font-bold text-[#1D3534] tracking-tight underline decoration-slate-100 decoration-2 underline-offset-4 group-hover:decoration-[#17686F]/30 transition-all">{enq.enquiryNumber}</span>
                              </div>
                           </TableCell>
                           <TableCell>
                              <Badge 
                                className={cn(
                                  "rounded-lg text-[9px] font-black px-3 py-1 uppercase tracking-widest border-0 shadow-sm",
                                  enq.status === "APPROVED" ? "bg-emerald-50 text-emerald-600" : 
                                  enq.status === "REJECTED" ? "bg-rose-50 text-rose-600" : 
                                  "bg-indigo-50 text-indigo-600"
                                )}
                              >
                                 {enq.status.replace("_", " ")}
                              </Badge>
                           </TableCell>
                           <TableCell className="text-[11px] font-bold text-slate-400 uppercase tracking-tighter">
                              {new Date(enq.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                           </TableCell>
                           <TableCell className="text-right pr-10">
                              <Link 
                                href={`/dashboard/enquiries/${enq.id}`}
                                className="h-10 w-10 inline-flex items-center justify-center bg-white border border-slate-100 rounded-xl shadow-sm hover:shadow-md hover:border-[#17686F]/20 transition-all"
                              >
                                 <ExternalLink className="h-4 w-4 text-slate-300 hover:text-[#17686F] transition-colors" />
                              </Link>
                           </TableCell>
                        </TableRow>
                     ))}
                     {client.enquiries.length === 0 && (
                        <TableRow>
                           <TableCell colSpan={4} className="h-64 text-center">
                               <div className="flex flex-col items-center gap-4 opacity-20">
                                  <History className="h-12 w-12" />
                                  <p className="text-[10px] font-black uppercase tracking-[0.4em] max-w-[200px]">No interaction history detected in local registry.</p>
                               </div>
                           </TableCell>
                        </TableRow>
                     )}
                  </TableBody>
               </Table>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
