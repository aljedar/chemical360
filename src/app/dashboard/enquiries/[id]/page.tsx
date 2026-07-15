/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = 'force-dynamic'
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { handleEnquiryStatusAction } from "@/app/actions/enquiry"
import { ArrowLeft, CheckCircle, XCircle, Hammer, Activity, Mail, ExternalLink } from "lucide-react"
import Link from "next/link"
import { CreateQuotationDialog } from "@/components/quotations/create-quotation-dialog"
import { NewItemDialog } from "@/components/item-master/new-item-dialog"
import { cn } from "@/lib/utils"
import { getServerSession } from "next-auth"
import { authOptions } from "@/lib/auth"
import { SendAcknowledgementButton } from "./send-ack-button"
import { ModifyEnquiryButton } from "./modify-enquiry-button"
import { CloseEnquiryButton } from "./close-enquiry-button"
export default async function EnquiryDetailPage({ params }: { params: { id: string } }) {
  const enquiry = await prisma.enquiry.findUnique({
    where: { id: params.id },
    include: {
      client: true,
      quotations: {
        orderBy: { version: 'desc' }
      }
    }
  })

  if (!enquiry) {
    notFound()
  }

  const session = await getServerSession(authOptions)
  const isAdmin = (session?.user as any)?.role === "ADMIN"
  const isApproved = enquiry.status === "APPROVED"
  const isLocked = enquiry.isClosed || enquiry.status === "REJECTED" || enquiry.status === "APPROVED"


  return (
    <div className="space-y-10 py-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/enquiries" className="h-12 w-12 flex items-center justify-center bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group">
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-[#17686F] transition-colors" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-black text-[#1D3534] tracking-tight">{enquiry.enquiryNumber}</h1>
              <Badge className={cn(
                "rounded-lg px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest",
                enquiry.status === "NEW" ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                enquiry.status === "APPROVED" ? "bg-blue-50 text-blue-600 border-blue-100" :
                enquiry.status === "REJECTED" ? "bg-rose-50 text-rose-600 border-rose-100" :
                "bg-slate-50 text-slate-600 border-slate-100"
              )}>
                {enquiry.status}
              </Badge>
              {enquiry.isClosed && (
                <Badge className="rounded-lg px-2.5 py-0.5 text-[10px] font-black uppercase tracking-widest bg-slate-800 text-slate-100">
                  CLOSED
                </Badge>
              )}
            </div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <span className="text-[#17686F]">{enquiry.client.name}</span>
              <span className="opacity-30">|</span>
              {new Date(enquiry.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isApproved && (
            <>
              <NewItemDialog 
                defaultFamily="MAP" 
                customTrigger={
                  <Button className="h-12 rounded-2xl bg-gradient-to-r from-[#17686F] to-[#07292A] hover:opacity-90 text-white font-bold text-[11px] uppercase tracking-widest px-6 shadow-sm transition-all gap-2 border-0">
                    <Hammer className="h-4 w-4" /> Initialize Item Creation
                  </Button>
                }
              />
              <CreateQuotationDialog enquiryId={enquiry.id} enquiryNumber={enquiry.enquiryNumber} />
            </>
          )}
          <ModifyEnquiryButton enquiry={enquiry} />
          <CloseEnquiryButton enquiry={enquiry} />
          <SendAcknowledgementButton enquiryId={enquiry.id} />
          <Button variant="outline" className="h-12 rounded-2xl border-slate-100 text-slate-600 font-bold text-[11px] uppercase tracking-widest px-6 shadow-sm hover:bg-slate-50 transition-all gap-2">
            <ExternalLink className="h-4 w-4" /> Export Protocol
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          {/* Details */}
          <Card className="rounded-[2.5rem] border-0 shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="p-10 border-b border-slate-50">
              <CardTitle className="text-[12px] font-black text-slate-300 uppercase tracking-[0.3em] flex items-center gap-4">
                <div className="h-2 w-2 rounded-full bg-[#17686F]" />
                Enquiry Description & Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10 space-y-8">
               <div className="bg-[#F8F9FA] rounded-3xl p-8 border border-slate-50">
                  <p className="text-[#2D3436] font-medium leading-relaxed text-[15px]">
                    {enquiry.description || "No detailed description provided for this protocol."}
                  </p>
               </div>

               <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Client Identity</p>
                    <p className="font-bold text-[#1D3534]">{enquiry.client.name}</p>
                    <p className="text-xs text-slate-400 font-medium">{enquiry.client.email || 'No email registered'}</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Registry ID</p>
                    <p className="font-bold text-[#1D3534]">{enquiry.enquiryNumber}</p>
                    <p className="text-xs text-slate-400 font-medium">Internal System Reference</p>
                  </div>
               </div>
            </CardContent>
          </Card>

          {/* Activity/Logs */}
          <Card className="rounded-[2.5rem] border-0 shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="p-10 border-b border-slate-50">
              <CardTitle className="text-[12px] font-black text-slate-300 uppercase tracking-[0.3em] flex items-center gap-4">
                <Activity className="h-4 w-4 text-[#17686F]" />
                Audit Log & Status Management
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10">
              <div className="space-y-8">
                {enquiry.reviewNotes && (
                  <div className="flex gap-6">
                    <div className="h-10 w-10 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                      <Mail className="h-5 w-5 text-slate-400" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] font-black text-[#17686F] uppercase tracking-widest">Protocol Notes</p>
                      <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-100">
                        &quot;{enquiry.reviewNotes}&quot;
                      </p>
                    </div>
                  </div>
                )}

                {enquiry.closeRemark && (
                  <div className="flex gap-6">
                    <div className="h-10 w-10 rounded-2xl bg-slate-800 flex items-center justify-center shrink-0 border border-slate-700">
                      <XCircle className="h-5 w-5 text-slate-100" />
                    </div>
                    <div className="space-y-2">
                      <p className="text-[11px] font-black text-slate-800 uppercase tracking-widest">Closing Remark</p>
                      <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-6 rounded-2xl border border-slate-200">
                        &quot;{enquiry.closeRemark}&quot;
                      </p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-4 p-6 bg-emerald-50/50 rounded-2xl border border-emerald-100/50">
                  <div className="h-3 w-3 rounded-full bg-emerald-500 animate-pulse" />
                  <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-[0.2em]">Current State: {enquiry.status}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-10">
          {/* Status Update Form */}
          <Card className="rounded-[2.5rem] border-0 shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
            <CardHeader className="p-10 border-b border-slate-50">
              <CardTitle className="text-[12px] font-black text-slate-300 uppercase tracking-[0.3em] flex items-center gap-4">
                <Hammer className="h-4 w-4 text-[#17686F]" />
                Review Protocol
              </CardTitle>
            </CardHeader>
            <CardContent className="p-10">
              <form action={handleEnquiryStatusAction} className="space-y-8">
                <input type="hidden" name="id" value={enquiry.id} />
                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">Registry Audit Notes</label>
                  <Textarea 
                    name="notes" 
                    placeholder="Enter decision rationale..." 
                    className="min-h-[160px] rounded-3xl border-slate-100 focus:border-[#17686F] focus:ring-4 focus:ring-[#17686F]/5 transition-all p-6 text-sm"
                    required
                    disabled={isLocked}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4 pt-4">
                  <Button 
                    type="submit" 
                    name="status" 
                    value="APPROVED"
                    disabled={isLocked}
                    className="h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-black uppercase text-[10px] tracking-[0.2em] shadow-lg shadow-emerald-200/50 border-0 gap-3"
                  >
                    <CheckCircle className="h-4 w-4" /> Review OK
                  </Button>
                  <Button 
                    type="submit" 
                    name="status" 
                    value="REJECTED"
                    disabled={isLocked}
                    className="h-14 rounded-2xl bg-rose-500 hover:bg-rose-600 text-white font-black uppercase text-[10px] tracking-[0.2em] shadow-lg shadow-rose-200/50 border-0 gap-3"
                  >
                    <XCircle className="h-4 w-4" /> Reject
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          {enquiry.quotations && enquiry.quotations.length > 0 && (
            <div className="space-y-4">
              <label className="text-[10px] text-slate-400 font-black uppercase tracking-[0.2em] block underline decoration-slate-200 underline-offset-8">Generated Quotations</label>
              <div className="space-y-3">
                {enquiry.quotations.map((quotation: any) => (
                  <Link key={quotation.id} href={`/dashboard/quotations/${quotation.id}`} className="block">
                     <div className="p-4 bg-slate-50 border border-slate-100 hover:border-[#17686F]/30 hover:bg-white transition-all group rounded-xl flex items-center justify-between">
                         <div className="flex flex-col">
                             <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">REV{Math.max(0, quotation.version - 1)}</span>
                             <span className="text-xs font-black text-slate-900 mt-1 tracking-widest group-hover:text-[#17686F]">{quotation.quotationNumber || `QUT-${quotation.id.slice(0,8).toUpperCase()}`}</span>
                         </div>
                     </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
