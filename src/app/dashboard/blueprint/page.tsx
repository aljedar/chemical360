import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BookOpen, Download, FileText, LayoutDashboard, Briefcase, Cog, ShoppingCart, ShoppingBag, Receipt, Zap, BarChart3, Settings, ShieldCheck, Map, ArrowRight } from "lucide-react"
import Link from "next/link"

export default function BlueprintPage() {
  const sections = [
    {
      title: "Command Center & Intelligence",
      icon: LayoutDashboard,
      description: "The central intelligence hub providing real-time activity feeds and strategic metrics for production and sales.",
      points: ["Real-time Activity Stream", "High-level performance KPIs", "Pending Action Matrix"]
    },
    {
      title: "Engineering & SKU Registry",
      icon: Cog,
      description: "Technical foundation where every item is registered with technical specs, BOMs, and manufacturing logic.",
      points: ["Item Master Registry", "Product Builder (BOM)", "Manufacturing Protocol"]
    },
    {
      title: "Sales & Commercial Engine",
      icon: FileText,
      description: "Version-controlled quotation system that bridges client enquiries to production authorization.",
      points: ["Quotation Versioning (v1-vN)", "Proforma Invoice Engine", "Approved Protocol Transfer"]
    },
    {
      title: "Supply Chain & Procurement",
      icon: ShoppingCart,
      description: "Automated procurement linked to job orders with strict audit trails for all supplier interactions.",
      points: ["PO Generation", "Supplier Node Registry", "LPO Tracking"]
    },
    {
      title: "Inventory & Traceability",
      icon: ShoppingBag,
      description: "Cradle-to-grave traceability for every material batch received and issued to production.",
      points: ["GRN (Goods Receipt)", "MIN (Material Issue)", "Batch-level Traceability"]
    },
    {
      title: "Logistics & Finance",
      icon: Receipt,
      description: "Final dispatch protocols and automated tax invoicing for transparent financial settlement.",
      points: ["Delivery Order (DO) Audit", "Tax Invoice Generation", "Settlement Ledger"]
    }
  ]

  return (
    <div className="space-y-12 py-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 bg-[#17686F] text-white rounded-[1.5rem] flex items-center justify-center shadow-xl shadow-[#17686F]/20">
              <BookOpen className="h-7 w-7" />
            </div>
            <div>
              <h1 className="text-4xl font-black tracking-tighter text-slate-900 uppercase">System Blueprint</h1>
              <p className="text-slate-400 text-sm font-bold uppercase tracking-[0.3em] mt-1">Operational Manual & Technical Guide</p>
            </div>
          </div>
        </div>
        
        <Link href="/dashboard/blueprint/pdf" target="_blank">
          <Button className="rounded-2xl bg-[#17686F] hover:bg-[#125358] text-white font-black uppercase text-xs tracking-widest gap-3 h-16 px-10 shadow-2xl shadow-[#17686F]/30 hover:scale-[1.02] active:scale-[0.98] transition-all">
            <Download className="h-5 w-5" /> Download System Manual (PDF)
          </Button>
        </Link>
      </div>

      {/* Operational Flow Visualization */}
      <Card className="rounded-[3rem] border-0 shadow-2xl shadow-slate-200/50 bg-white overflow-hidden">
        <CardHeader className="bg-slate-50/50 p-10 border-b border-slate-100">
           <CardTitle className="text-xs font-black uppercase tracking-[0.4em] text-[#17686F] flex items-center gap-4">
              <Map className="h-4 w-4" /> Operational Architecture
           </CardTitle>
        </CardHeader>
        <CardContent className="p-12">
           <div className="relative">
              {/* Simplified Visual Flow */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative z-10">
                 {[
                   { label: "Leads", sub: "Enquiry Node", color: "bg-slate-100" },
                   { label: "Engineering", sub: "Product Builder", color: "bg-[#17686F]/10" },
                   { label: "Production", sub: "Job Order Hub", color: "bg-[#17686F] text-white" },
                   { label: "Settlement", sub: "Invoice & DO", color: "bg-black text-white" }
                 ].map((step, idx) => (
                   <div key={idx} className={`p-8 rounded-[2rem] border border-slate-100 flex flex-col items-center justify-center text-center space-y-2 shadow-xl ${step.color}`}>
                      <span className="text-[10px] font-black uppercase tracking-widest opacity-60">{step.sub}</span>
                      <span className="text-lg font-black uppercase tracking-tighter">{step.label}</span>
                   </div>
                 ))}
              </div>
              <div className="hidden md:block absolute top-1/2 left-0 w-full h-1 bg-slate-100 -translate-y-1/2 z-0" />
           </div>
        </CardContent>
      </Card>

      {/* Module Breakdown */}
      <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        {sections.map((section, idx) => (
          <Card key={idx} className="rounded-[2.5rem] border-0 shadow-xl shadow-slate-200/40 bg-white hover:translate-y-[-4px] transition-all duration-300">
            <CardHeader className="pb-4">
              <div className="h-12 w-12 bg-slate-50 text-[#17686F] rounded-2xl flex items-center justify-center mb-4">
                <section.icon className="h-5 w-5" />
              </div>
              <CardTitle className="text-lg font-black uppercase tracking-tight text-slate-900">{section.title}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <p className="text-sm text-slate-500 leading-relaxed font-medium">
                {section.description}
              </p>
              <div className="space-y-3">
                {section.points.map((point, pIdx) => (
                  <div key={pIdx} className="flex items-center gap-3">
                    <ShieldCheck className="h-4 w-4 text-[#17686F]" />
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">{point}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Technical Integrity */}
      <Card className="rounded-[3rem] bg-slate-900 text-white p-12 overflow-hidden relative">
         <div className="relative z-10 space-y-6">
            <h2 className="text-3xl font-black uppercase tracking-tighter">Technical Integrity & Security</h2>
            <div className="grid md:grid-cols-3 gap-12">
               <div className="space-y-2">
                  <span className="text-[#17686F] font-black text-[10px] uppercase tracking-widest">Stack</span>
                  <p className="text-slate-400 text-sm leading-relaxed">Built with Next.js 14, Prisma ORM, and PostgreSQL for maximum performance and reliability.</p>
               </div>
               <div className="space-y-2">
                  <span className="text-[#17686F] font-black text-[10px] uppercase tracking-widest">Audit</span>
                  <p className="text-slate-400 text-sm leading-relaxed">Full system-wide audit logs tracking every change, deletion, and status update.</p>
               </div>
               <div className="space-y-2">
                  <span className="text-[#17686F] font-black text-[10px] uppercase tracking-widest">Reports</span>
                  <p className="text-slate-400 text-sm leading-relaxed">Server-side high-fidelity PDF generation ensures brand consistency for all documents.</p>
               </div>
            </div>
         </div>
         <div className="absolute top-0 right-0 w-64 h-64 bg-[#17686F] blur-[120px] opacity-20 -mr-32 -mt-32" />
      </Card>
    </div>
  )
}
