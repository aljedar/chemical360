/* eslint-disable @typescript-eslint/no-explicit-any */
import { Zap, Mail, Bell, RefreshCw, ChevronRight, Activity, CheckCircle, Clock } from "lucide-react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const automations = [
  {
    name: "Invoice Overdue Alert",
    description: "Automatically notifies finance team when an invoice passes its due date without payment.",
    trigger: "Invoice Due Date",
    action: "Send Email Alert",
    status: "ACTIVE",
    lastRun: "2 hours ago",
    icon: Bell,
    color: "text-rose-600",
    bg: "bg-rose-50",
    border: "border-rose-100",
  },
  {
    name: "Job Order Status Update",
    description: "Sends production team notification when a job order status changes to IN_PROGRESS.",
    trigger: "Job Order Status Change",
    action: "Push Notification",
    status: "ACTIVE",
    lastRun: "5 hours ago",
    icon: RefreshCw,
    color: "text-amber-600",
    bg: "bg-amber-50",
    border: "border-amber-100",
  },
  {
    name: "New Enquiry Assignment",
    description: "Auto-assigns new enquiries to available sales representatives in round-robin rotation.",
    trigger: "New Enquiry Created",
    action: "Assign + Email",
    status: "PAUSED",
    lastRun: "1 day ago",
    icon: Mail,
    color: "text-indigo-600",
    bg: "bg-indigo-50",
    border: "border-indigo-100",
  },
  {
    name: "Monthly Revenue Report",
    description: "Generates and emails a monthly revenue summary PDF to management on the 1st of each month.",
    trigger: "Monthly Schedule",
    action: "Generate & Email PDF",
    status: "ACTIVE",
    lastRun: "14 days ago",
    icon: Activity,
    color: "text-[#17686F]",
    bg: "bg-[#17686F]/5",
    border: "border-[#17686F]/10",
  },
]

export default function AutomationPage() {
  return (
    <div className="space-y-8 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold text-[#1D3534] tracking-tight">Automation</h1>
        <div className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl border border-slate-100 shadow-sm">
          <div className="h-2.5 w-2.5 rounded-full bg-[#17686F] animate-pulse" />
          <span className="text-[11px] font-black uppercase tracking-widest text-[#1D3534] opacity-70">
            {automations.filter(a => a.status === "ACTIVE").length} Processors Active
          </span>
        </div>
      </div>

      <div className="space-y-4">
        {automations.map((auto) => (
          <Card key={auto.name} className="rounded-[2rem] border border-slate-50 bg-white shadow-xl shadow-slate-200/20 hover:shadow-2xl hover:shadow-[#17686F]/10 transition-all duration-500 group overflow-hidden">
            <div className="p-10 flex flex-col md:flex-row md:items-center gap-8">
              <div className={`h-16 w-16 rounded-[1.25rem] flex items-center justify-center border shrink-0 transition-transform group-hover:scale-110 duration-500 ${auto.bg} ${auto.color} ${auto.border}`}>
                <auto.icon className="h-7 w-7" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-4 mb-3">
                  <h3 className="text-lg font-black text-[#1D3534] tracking-tight">{auto.name}</h3>
                  <Badge className={`text-[9px] font-black uppercase tracking-widest px-4 py-1.5 rounded-xl border-0 shadow-sm ${auto.status === "ACTIVE" ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
                    {auto.status}
                  </Badge>
                </div>
                <p className="text-sm font-medium text-slate-400 mb-6 leading-relaxed max-w-3xl">{auto.description}</p>
                <div className="flex flex-wrap items-center gap-6">
                  <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 px-4 py-2 rounded-xl">
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    Trigger: <span className="text-[#1D3534]">{auto.trigger}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-50 px-4 py-2 rounded-xl">
                    <CheckCircle className="h-3.5 w-3.5 text-[#17686F]" />
                    Action: <span className="text-[#1D3534]">{auto.action}</span>
                  </div>
                  <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-300 ml-auto">
                    <Clock className="h-3.5 w-3.5" />
                    Last audit: {auto.lastRun}
                  </div>
                </div>
              </div>
              <div className="h-10 w-10 rounded-full bg-slate-50 flex items-center justify-center text-[#1D3534] opacity-20 group-hover:opacity-100 group-hover:bg-[#17686F] group-hover:text-white transition-all cursor-pointer">
                <ChevronRight className="h-5 w-5" />
              </div>
            </div>
            <div className="h-1.5 w-0 group-hover:w-full transition-all duration-1000 bg-[#17686F]" />
          </Card>
        ))}
      </div>

      <div className="p-10 rounded-[2.5rem] bg-[#1D3534] text-white flex items-center gap-8 relative overflow-hidden group">
        <div className="absolute -right-4 -bottom-4 opacity-[0.05] scale-[2.5] text-[#17686F] group-hover:scale-[3] transition-transform duration-[2000ms]">
           <Zap className="h-32 w-32" />
        </div>
        <div className="h-20 w-20 rounded-3xl bg-[#17686F]/20 border border-[#17686F]/30 flex items-center justify-center shrink-0">
          <Zap className="h-10 w-10 text-[#17686F]" />
        </div>
        <div className="relative z-10">
          <p className="text-xl font-black tracking-tight">Custom Logic Integration</p>
          <p className="text-sm text-teal-200/60 mt-2 max-w-2xl font-medium leading-relaxed">Connect with the CHEMICAL 360 integration API to build bespoke workflows for your unique manufacturing business processes.</p>
        </div>
      </div>
    </div>
  )
}
