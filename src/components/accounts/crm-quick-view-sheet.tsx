"use client"

import * as React from "react"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { getCRMContactQuickView } from "@/app/actions/accounting"
import { Building2, Mail, Phone, MapPin, Globe, CreditCard, History, Loader2, ArrowUpRight, ArrowDownLeft, Receipt, CheckCircle2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { format } from "date-fns"

interface CRMQuickViewSheetProps {
  crmId: string
  crmType: "CLIENT" | "SUPPLIER"
  triggerCode: string // e.g. ALJE
}

export function CRMQuickViewSheet({ crmId, crmType, triggerCode }: CRMQuickViewSheetProps) {
  const [open, setOpen] = React.useState(false)
  const [loading, setLoading] = React.useState(false)
  const [data, setData] = React.useState<any>(null)

  React.useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open, crmId, crmType])

  const loadData = async () => {
    setLoading(true)
    try {
      const res = await getCRMContactQuickView(crmId, crmType)
      if (res.success) {
        setData(res)
      } else {
        toast.error(res.message || "Failed to load details")
      }
    } catch (e) {
      toast.error("Failed to load details")
    } finally {
      setLoading(false)
    }
  }

  const shortCode = React.useMemo(() => {
    if (!data?.profile?.name) return triggerCode
    const clean = data.profile.name.replace(/[^a-zA-Z]/g, '').toUpperCase()
    if (crmType === 'CLIENT') {
      if (clean.length < 3) return clean.padEnd(3, 'X')
      return clean.substring(0, 3)
    } else {
      if (clean.length < 4) return clean.padEnd(4, 'X')
      return clean.substring(0, 4)
    }
  }, [data?.profile?.name, triggerCode, crmType])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button 
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setOpen(true);
          }}
          className="ml-2 inline-flex items-center px-2 py-0.5 rounded bg-[#17686F] hover:bg-[#17686F]/90 text-white text-[10px] font-black tracking-widest uppercase transition-colors shrink-0 shadow-sm border-none"
        >
          #{shortCode}
        </button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl bg-white rounded-[3rem] border-none shadow-2xl overflow-hidden p-0 flex flex-col max-h-[85vh] z-[100]">
        {loading ? (
          <div className="h-[400px] flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-[#17686F]" />
            <p className="text-xs font-bold uppercase tracking-widest">Retrieving CRM Profile...</p>
          </div>
        ) : data ? (
          <div className="flex flex-col overflow-hidden">
            {/* Header Banner */}
            <div className="bg-gradient-to-br from-[#17686F] to-[#07292A] p-8 text-white relative shrink-0">
              <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl" />
              <div className="flex items-center justify-between gap-4 relative z-10">
                <div className="flex items-center gap-4">
                  <div className="h-14 w-14 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                    <Building2 className="h-7 w-7 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black tracking-tight leading-tight">{data.profile.name}</h2>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-white/15 text-white tracking-widest uppercase">
                        #{shortCode}
                      </span>
                      <span className="text-[10px] font-bold text-white/60">
                        {crmType === 'CLIENT' ? 'Debtor Profile' : 'Creditor Profile'}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <Badge className="bg-emerald-500 hover:bg-emerald-600 text-white border-none text-[9px] font-black uppercase tracking-widest py-1 px-3">
                    {data.profile.status}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 scrollbar-hide max-h-[55vh]">
              {/* Financial Balance Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 rounded-[1.5rem] bg-slate-50 border border-slate-100 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      {crmType === 'CLIENT' ? 'Outstanding Debt' : 'Outstanding Bills'}
                    </p>
                    <p className="text-2xl font-black text-slate-800 mt-1">
                      AED {crmType === 'CLIENT' 
                        ? data.balances.outstandingInvoices.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                        : data.balances.outstandingBills.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
                      }
                    </p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600">
                    <Receipt className="h-5 w-5" />
                  </div>
                </div>

                <div className="p-5 rounded-[1.5rem] bg-[#17686F]/5 border border-[#17686F]/10 shadow-sm flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black text-[#17686F]/60 uppercase tracking-widest">Total Payments</p>
                    <p className="text-2xl font-black text-[#17686F] mt-1">
                      AED {data.balances.totalPaid.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="h-10 w-10 rounded-xl bg-[#17686F]/10 flex items-center justify-center text-[#17686F]">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>
              </div>

              {/* Profile Details Card */}
              <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-50 bg-slate-50/50 flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-[#17686F]" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">Company Information</h3>
                </div>
                <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-y-4 gap-x-6 text-xs">
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">TRN Number</span>
                    <span className="font-semibold text-slate-700">{data.profile.trn}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">Country</span>
                    <span className="font-semibold text-slate-700">{data.profile.country}</span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">Email</span>
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <Mail className="h-3 w-3 opacity-60" /> {data.profile.email}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">Phone</span>
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <Phone className="h-3 w-3 opacity-60" /> {data.profile.phone}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">Website</span>
                    <span className="font-semibold text-slate-700 flex items-center gap-1.5">
                      <Globe className="h-3 w-3 opacity-60" /> {data.profile.website}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="font-bold text-slate-400">Category & Class</span>
                    <span className="font-semibold text-slate-700">
                      {data.profile.category} (Class {data.profile.class})
                    </span>
                  </div>
                  <div className="col-span-1 sm:col-span-2 flex flex-col gap-1 pt-2 border-t border-slate-50">
                    <span className="font-bold text-slate-400">Address</span>
                    <span className="font-semibold text-slate-600 flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 mt-0.5 opacity-60 shrink-0" /> {data.profile.address}
                    </span>
                  </div>
                </div>
              </div>

              {/* Timeline Transaction History */}
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#17686F]" />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-700">A-to-Z Transaction History</h3>
                </div>
                
                {data.transactions.length === 0 ? (
                  <p className="text-xs text-slate-400 font-medium italic text-center py-6">No posted ledger transactions found for this contact.</p>
                ) : (
                  <div className="space-y-3">
                    {data.transactions.map((tx: any) => {
                      const isDebit = tx.debit > 0
                      const amount = isDebit ? tx.debit : tx.credit
                      return (
                        <div key={tx.id} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-all flex items-center justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div className={cn(
                              "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm",
                              isDebit 
                                ? "bg-emerald-500/10 text-emerald-600" 
                                : "bg-rose-500/10 text-rose-600"
                            )}>
                              {isDebit ? <ArrowUpRight className="h-4 w-4" /> : <ArrowDownLeft className="h-4 w-4" />}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-black text-slate-800 tracking-tight">{tx.journalNumber}</span>
                                <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded bg-slate-200/50 text-slate-500">
                                  {tx.sourceType}
                                </span>
                              </div>
                              <p className="text-[11px] font-bold text-slate-500 mt-1 max-w-[320px] truncate" title={tx.description}>
                                {tx.description}
                              </p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-tighter mt-0.5">
                                {format(new Date(tx.date), "dd MMM yyyy")} • {tx.accountCode} ({tx.accountName})
                              </p>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <span className={cn("text-[13px] font-black", isDebit ? "text-emerald-600" : "text-rose-600")}>
                              {isDebit ? "+" : "-"} AED {amount.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="h-[200px] flex items-center justify-center text-slate-400 text-xs font-bold uppercase">
            Failed to retrieve CRM record.
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
