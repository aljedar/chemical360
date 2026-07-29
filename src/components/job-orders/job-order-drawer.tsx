"use client"

import * as React from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Briefcase, Calendar, User, FileText, ArrowRight, Package, CheckCircle2, Building2 } from "lucide-react"
import Link from "next/link"
import { getJobOrderDetailsForDrawer } from "@/app/actions/job-order-drawer"

interface JobOrderSlideDrawerProps {
  jobOrderId: string
  displayNumber?: string
  clientName?: string
  children: React.ReactNode
}

export function JobOrderSlideDrawer({
  jobOrderId,
  displayNumber,
  clientName,
  children,
}: JobOrderSlideDrawerProps) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [data, setData] = React.useState<any>(null)

  const fetchDetails = async () => {
    if (!jobOrderId || jobOrderId === "N/A") return
    setLoading(true)
    try {
      const res = await getJobOrderDetailsForDrawer(jobOrderId)
      setData(res)
    } catch (err) {
      console.error("Failed to load slide-over details:", err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v)
        if (v && !data) {
          fetchDetails()
        }
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="fixed right-0 top-0 bottom-0 left-auto translate-x-0 translate-y-0 max-w-xl w-full h-full rounded-none border-l border-slate-100 bg-[#FBFCFD] shadow-2xl p-0 flex flex-col z-[100] outline-none animate-in slide-in-from-right duration-300">
        {/* HEADER BAR */}
        <div className="px-8 py-6 border-b border-slate-100 bg-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
              <Briefcase className="h-6 w-6" />
            </div>
            <div className="flex flex-col">
              <div className="flex items-center gap-3">
                <span className="text-xl font-black text-slate-900 tracking-tight">
                  {data?.jobOrderNumber || displayNumber || "Job Order Detail"}
                </span>
                {data?.status && (
                  <Badge className="bg-[#17686F] text-white rounded-lg px-2.5 py-0.5 font-black text-[9px] uppercase tracking-widest border-0">
                    {data.status}
                  </Badge>
                )}
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                Operation Target & Production Summary
              </span>
            </div>
          </div>
        </div>

        {/* CONTENT BODY */}
        <ScrollArea className="flex-1 p-8">
          {loading ? (
            <div className="p-20 text-center flex flex-col items-center justify-center gap-4">
              <div className="h-10 w-10 border-4 border-[#17686F] border-t-transparent rounded-full animate-spin" />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                Fetching Operation Metrics…
              </span>
            </div>
          ) : data ? (
            <div className="space-y-8">
              {/* CLIENT CARD */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#17686F]">
                  Client Target Info
                </span>
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-400">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-lg font-black text-slate-900 leading-tight">
                      {data.clientName || clientName || "General Allocation"}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">
                      {data.clientEmail || "No Email Specified"}
                    </span>
                  </div>
                </div>
              </div>

              {/* TIMELINE METRICS */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                  <Calendar className="h-5 w-5 text-[#17686F]" />
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                      Start Date
                    </span>
                    <span className="text-xs font-black text-slate-800">
                      {data.startDate
                        ? new Date(data.startDate).toLocaleDateString("en-GB")
                        : "N/A"}
                    </span>
                  </div>
                </div>
                <div className="bg-white p-5 rounded-2xl border border-slate-100 flex items-center gap-4">
                  <User className="h-5 w-5 text-violet-500" />
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest">
                      Lead Lead
                    </span>
                    <span className="text-xs font-black text-slate-800">
                      {data.assignedTo || "Unassigned"}
                    </span>
                  </div>
                </div>
              </div>

              {/* ITEMS & BILL OF MATERIALS */}
              <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#17686F]">
                    Production Items ({data.items?.length || 0})
                  </span>
                  <span className="text-xs font-black text-[#17686F]">
                    AED {(data.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="divide-y divide-slate-50">
                  {data.items?.map((item: any, idx: number) => (
                    <div key={idx} className="py-3 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Package className="h-4 w-4 text-slate-400 shrink-0" />
                        <div className="flex flex-col">
                          <span className="text-xs font-bold text-slate-800 leading-tight">
                            {item.itemMaster?.description || item.description || "Material Line Item"}
                          </span>
                          <span className="text-[10px] font-medium text-slate-400">
                            {item.quantity} {item.unit || "PCS"} @ AED {item.unitPrice}
                          </span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-slate-900">
                        AED {(item.totalPrice || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  ))}
                  {(!data.items || data.items.length === 0) && (
                    <p className="text-xs text-slate-400 py-4 italic text-center">
                      No items linked to this Job Order.
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </ScrollArea>

        {/* FOOTER BAR */}
        <div className="p-6 bg-white border-t border-slate-100 shrink-0 flex items-center justify-between">
          <Link href={`/dashboard/job-orders/${jobOrderId}`} className="w-full">
            <Button className="w-full h-12 rounded-2xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-[10px] tracking-widest shadow-lg flex items-center justify-center gap-3 border-0">
              Open Full Control Panel <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  )
}
