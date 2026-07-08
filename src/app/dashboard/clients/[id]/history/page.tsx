import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { History, FileText, ArrowLeft, CheckCircle2 } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ClientHistoryPipeline } from "./client-history-pipeline"

export default async function ClientHistoryPage({ params }: { params: { id: string } }) {
  const client = await prisma.client.findUnique({
    where: { id: params.id },
    include: {
      enquiries: {
        include: {
          quotations: {
            include: { quotationItems: true }
          }
        }
      },
      jobOrders: {
        include: { 
          items: { include: { itemMaster: true } },
          invoices: { include: { items: true } }
        }
      },
      customerTransactions: {
        include: { payment: true },
        orderBy: { date: 'desc' }
      }
    }
  })

  if (!client) notFound()

  // Flatten data
  const allEnquiries = client.enquiries
  const allQuotations = client.enquiries.flatMap(enq => enq.quotations)
  
  // Flatten job orders and invoices
  const allJobOrders = client.jobOrders
  const allInvoices = client.jobOrders.flatMap(jo => jo.invoices)

  // Map to unified pipeline format
  const pipelineData: any[] = []

  allEnquiries.forEach(enq => {
    pipelineData.push({
      id: `enq-${enq.id}`,
      date: enq.createdAt,
      type: "ENQUIRY",
      refNumber: enq.enquiryNumber || "DRAFT",
      status: enq.status,
      clientPo: "", 
      itemsSummary: [],
      totalValue: 0
    })
  })

  allQuotations.forEach(q => {
    pipelineData.push({
      id: `q-${q.id}`,
      date: q.createdAt,
      type: "QUOTATION",
      refNumber: q.quotationNumber || "DRAFT",
      status: q.status,
      clientPo: q.clientPurchaseOrder || "",
      itemsSummary: q.quotationItems.map(qi => ({ qty: qi.qty, description: qi.itemCode, price: qi.unitPrice })),
      totalValue: q.quotationItems.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0)
    })
  })

  allJobOrders.forEach(jo => {
    pipelineData.push({
      id: `jo-${jo.id}`,
      date: jo.startDate || new Date(), // JobOrder uses startDate
      type: "JOB_ORDER",
      refNumber: jo.jobOrderNumber || "DRAFT",
      status: jo.status,
      clientPo: jo.clientPurchaseOrder || "",
      itemsSummary: jo.items.map(ji => ({ qty: ji.quantity, description: ji.itemMaster?.itemCode || "Item", price: ji.unitPrice })),
      totalValue: jo.totalPrice
    })
  })

  allInvoices.forEach(inv => {
    pipelineData.push({
      id: `inv-${inv.id}`,
      date: inv.issuedAt,
      type: "INVOICE",
      refNumber: inv.invoiceNumber,
      status: inv.status,
      clientPo: inv.lpoNumber || "",
      itemsSummary: inv.items ? (inv.items as any[]).map(ii => ({ qty: ii.quantity, description: ii.description, price: ii.unitPrice })) : [],
      totalValue: inv.amount
    })
  })

  // Add customer transactions (e.g. accounting journals, receipts, PDCs)
  client.customerTransactions.forEach(ct => {
    let type = "ACCOUNTING_TX";
    let status = "POSTED";
    let description = `${ct.type} Transaction`;

    if (ct.type === "JOURNAL") {
      type = "MANUAL_JOURNAL";
      description = ct.description || "Manual Journal Entry";
    } else if (ct.payment && (ct.payment.paymentMode === "CHEQUE" || ct.payment.paymentMode === "PDC")) {
      type = "PDC";
      status = ct.payment.chequeStatus ? `PDC ${ct.payment.chequeStatus}` : "PDC PENDING";
      const dueDateStr = ct.payment.dueDate ? new Date(ct.payment.dueDate).toLocaleDateString('en-GB') : "N/A";
      description = `PDC Cheque - Ref: ${ct.payment.reference || "N/A"}, Due: ${dueDateStr}${ct.description ? ` (${ct.description})` : ""}`;
    }

    pipelineData.push({
      id: `ct-${ct.id}`,
      date: ct.date,
      type,
      refNumber: ct.reference || ct.type,
      status,
      clientPo: "",
      itemsSummary: [{ qty: 1, description, price: ct.amount }],
      totalValue: ct.amount,
      href: `/dashboard/accounts/journals`   // no detail page yet — links to journal list
    })
  })

  // Sort unified timeline by date descending
  pipelineData.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  
  // Calculate totals
  const totalRevenue = allQuotations
    .filter(q => q.status === "APPROVED" || q.clientResponse === "APPROVED")
    .reduce((sum, q) => {
      return sum + q.quotationItems.reduce((itemSum, item) => itemSum + (item.qty * item.unitPrice), 0)
    }, 0)

  return (
    <div className="p-8 space-y-12 pb-24 max-w-7xl mx-auto">
      <div className="flex items-center gap-6">
        <Link href={`/dashboard/clients/${client.id}`}>
          <Button variant="ghost" className="h-12 w-12 rounded-2xl bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all p-0">
             <ArrowLeft className="h-5 w-5 text-slate-400" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Client History"
          title={`History: ${client.name}`}
          description="Unified history of quotations, job orders, and invoices."
          icon={History}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Documents</p>
            <h3 className="text-3xl font-black text-[#1D3534]">{pipelineData.length}</h3>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
            <FileText className="h-8 w-8" />
          </div>
        </div>
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Approved Quote Value</p>
            <h3 className="text-3xl font-black text-[#1D3534]">{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-lg text-slate-400">AED</span></h3>
          </div>
          <div className="h-16 w-16 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500">
            <CheckCircle2 className="h-8 w-8" />
          </div>
        </div>
      </div>

      <div className="space-y-8">
        <ClientHistoryPipeline data={pipelineData} />
      </div>
    </div>
  )
}
