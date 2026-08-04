/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, ExternalLink, ShieldCheck, Globe, Hash, Landmark, FileText, CheckCircle2, Link as LinkIcon, Mail, Phone, MapPin } from "lucide-react"
import Link from "next/link"
import { NewEnquiryDialog } from "@/components/enquiries/new-enquiry-dialog"
import { EditClientDialog } from "@/components/clients/edit-client-dialog"
import { cn } from "@/lib/utils"
import { ClientHistoryPipeline } from "./client-history-pipeline"
import { generateUniqueShortcode } from "@/lib/shortcode"

export const dynamic = "force-dynamic"

export default async function ClientDetailPage({ params }: { params: { id: string } }) {
  const client = await prisma.client.findUnique({
    where: { id: params.id },
    include: {
      enquiries: {
        orderBy: { createdAt: 'desc' },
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

  if (!client) {
    notFound()
  }

  // Fetch list for dialogs – using simple select to avoid schema issues
  const clientsList = await prisma.client.findMany({
    select: { id: true, name: true }
  })

  // Flatten data for the pipeline
  const allEnquiries = client.enquiries
  const allQuotations = client.enquiries.flatMap(enq => enq.quotations)
  
  // Fetch linked AR Ledger Account (Debtors 1205)
  const linkedArAccount = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: client.name, mode: 'insensitive' } },
        { accountNumber: client.clientCode || '' }
      ],
      accountNumber: { startsWith: '1205' }
    }
  })

  // Flatten job orders and invoices
  const allJobOrders = client.jobOrders
  const allInvoices = client.jobOrders.flatMap(jo => jo.invoices)

  const totalInvoiced = allInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0)
  const totalPaid = allInvoices.reduce((sum, inv) => sum + (inv.amountPaid || 0), 0)
  const arBalance = Math.max(0, totalInvoiced - totalPaid)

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
      totalValue: 0,
      href: `/dashboard/enquiries/${enq.id}`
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
      totalValue: q.quotationItems.reduce((sum, item) => sum + (item.qty * item.unitPrice), 0),
      href: `/dashboard/quotations/${q.id}`
    })
  })

  allJobOrders.forEach(jo => {
    pipelineData.push({
      id: `jo-${jo.id}`,
      date: jo.startDate || new Date(),
      type: "JOB_ORDER",
      refNumber: jo.jobOrderNumber || "DRAFT",
      status: jo.status,
      clientPo: jo.clientPurchaseOrder || "",
      itemsSummary: jo.items.map(ji => ({ qty: ji.quantity, description: ji.itemMaster?.itemCode || "Item", price: ji.unitPrice })),
      totalValue: jo.totalPrice,
      href: `/dashboard/job-orders/${jo.id}`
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
      totalValue: inv.amount,
      href: `/dashboard/invoices/${inv.id}`
    })
  })

  // Add customer transactions (e.g. accounting journals, receipts)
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
  
  // Load all clients ordered by createdAt to generate stable, unique 3-letter codes
  const allClients = await prisma.client.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true }
  })
  const taken = new Set<string>()
  let crmCode = "TOT" // fallback
  for (const c of allClients) {
    const code = generateUniqueShortcode(c.name, taken)
    taken.add(code)
    if (c.id === client.id) {
      crmCode = code
    }
  }

  // Calculate unique document count (exclude enquiries, merge quotation revisions)
  const uniqueQuotationNumbers = new Set<string>()
  allQuotations.forEach(q => {
    if (q.quotationNumber) {
      const baseNo = q.quotationNumber.split(" REV")[0]
      uniqueQuotationNumbers.add(baseNo)
    }
  })
  const totalDocuments = uniqueQuotationNumbers.size + allJobOrders.length + allInvoices.length
  // Calculate totals
  const totalRevenue = allQuotations
    .filter(q => q.status === "APPROVED" || q.clientResponse === "APPROVED")
    .reduce((sum, q) => {
      return sum + q.quotationItems.reduce((itemSum, item) => itemSum + (item.qty * item.unitPrice), 0)
    }, 0)

  return (
    <div className="space-y-10 py-4 px-10 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-6">
          <Link href="/dashboard/clients" className="h-12 w-12 flex items-center justify-center bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all group shrink-0">
            <ArrowLeft className="h-5 w-5 text-slate-400 group-hover:text-[#17686F] transition-colors" />
          </Link>
          <div className="space-y-1">
            <div className="flex items-center gap-3">
               <h1 className="text-3xl font-black tracking-tighter text-[#1D3534]">
                  {client.name}
               </h1>
               <Badge className="bg-[#17686F]/10 text-[#17686F] hover:bg-[#17686F]/20 border-0 rounded-lg px-3 py-1 text-[10px] font-bold uppercase tracking-widest shrink-0">
                  {client.category || "General Partner"}
               </Badge>
            </div>
            <p className="text-slate-400 text-[10px] font-bold uppercase tracking-[0.3em] flex items-center gap-2">
               <span>Client Tag:</span>
               <span className="text-[#17686F] font-black bg-[#17686F]/10 px-2 py-0.5 rounded-md border border-[#17686F]/20">
                 TAG: {crmCode}
               </span>
               {client.clientCode && /^\d+$/.test(client.clientCode) && (
                 <span className="text-slate-500 font-mono text-[10px] font-semibold">
                   · GL: {client.clientCode}
                 </span>
               )}
            </p>
          </div>
        </div>
        <div className="flex gap-3 shrink-0">
           <EditClientDialog client={client as any} />
           <NewEnquiryDialog clients={clientsList} />
        </div>
      </div>

      <div className="space-y-8">
        
        {/* ROW 1: CUSTOMER ACCOUNT & FINANCIAL STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Documents</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalDocuments}</h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Approved Quotes</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Invoiced</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalInvoiced.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-500 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">AR Balance Due</p>
              <h3 className="text-2xl font-black text-rose-600">{arBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
              <Landmark className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* CUSTOMER GENERAL LEDGER ACCOUNT LINK BANNER */}
        <div className="bg-gradient-to-r from-[#1D3534] to-[#17686F] p-6 rounded-[2rem] text-white shadow-xl shadow-[#1D3534]/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-teal-200 shrink-0 border border-white/10">
              <Landmark className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-teal-300">Linked Customer AR Account</span>
                <Badge className="bg-teal-400/20 text-teal-200 border-0 rounded-md text-[9px] font-bold">1205 DEBTORS</Badge>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white mt-1">
                {linkedArAccount ? '[' + linkedArAccount.accountNumber + '] ' + linkedArAccount.name : '[' + (client.clientCode || '1205') + '] ' + client.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto justify-end">
            {linkedArAccount && (
              <Link 
                href={'/dashboard/accounts/reports/subledger?account=' + linkedArAccount.accountNumber}
                className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs flex items-center gap-2 border border-white/20 transition-all shadow-sm shrink-0"
              >
                <ExternalLink className="h-4 w-4" /> Open GL Subledger
              </Link>
            )}
            <Link 
              href={'/dashboard/accounts/payments-received?client=' + encodeURIComponent(client.name)}
              className="px-5 py-3 bg-teal-500 hover:bg-teal-400 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" /> Record Payment
            </Link>
          </div>
        </div>

        {/* ROW 2: CORPORATE METADATA */}
        <Card className="rounded-[2rem] border-0 shadow-xl shadow-slate-200/50 bg-white overflow-hidden">
          <CardHeader className="border-b border-slate-50 bg-[#F8F9FA]/50 py-4 px-8">
            <CardTitle className="text-[10px] font-black uppercase tracking-[0.35em] text-slate-400 flex items-center gap-3">
               <ShieldCheck className="h-4 w-4 text-[#17686F]" /> Corporate Metadata
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8">
             <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                
                {/* Col 1 */}
                <div className="space-y-6">
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <Landmark className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Tax Registration (TRN)</p>
                          <p className="text-[14px] font-bold text-[#1D3534] tracking-tight truncate">{client.trn || "NOT REGISTERED"}</p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <Globe className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Base of Operations</p>
                          <p className="text-[14px] font-bold text-[#1D3534] tracking-tight truncate">{client.country || "United Arab Emirates"}</p>
                       </div>
                    </div>
                </div>

                {/* Col 2 */}
                <div className="space-y-6">
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <LinkIcon className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Official Website</p>
                          <p className="text-[13px] font-bold text-[#17686F] underline decoration-[#17686F]/30 truncate block">{client.website || "N/A"}</p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <Mail className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Corporate Email</p>
                          <p className="text-[13px] font-bold text-[#1D3534] truncate block">{client.email || "N/A"}</p>
                       </div>
                    </div>
                </div>

                {/* Col 3 */}
                <div className="space-y-6">
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <Phone className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Phone Number</p>
                          <p className="text-[13px] font-bold text-[#1D3534] truncate block">{client.phone || "N/A"}</p>
                       </div>
                    </div>
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <MapPin className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">Registered Address</p>
                          <p className="text-[12px] font-bold text-slate-600 line-clamp-2 block">{client.address || "N/A"}</p>
                       </div>
                    </div>
                </div>

                {/* Col 4 */}
                <div className="flex flex-col gap-4 h-full">
                    <div className="flex items-start gap-4">
                       <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center shrink-0 border border-slate-100">
                          <Hash className="h-5 w-5 text-slate-400" />
                       </div>
                       <div className="space-y-1 overflow-hidden">
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none">System Node</p>
                          <p className="text-[12px] font-bold text-slate-500 uppercase truncate">{client.id}</p>
                       </div>
                    </div>
                    
                    <div className="p-4 bg-[#1D3534] rounded-2xl text-white shadow-lg shadow-[#1D3534]/10 relative overflow-hidden group flex-1 flex flex-col justify-center min-h-[80px]">
                      <div className="absolute right-0 top-0 h-full w-24 bg-gradient-to-l from-white/5 to-transparent skew-x-12 translate-x-12 group-hover:translate-x-0 transition-transform duration-700" />
                      <label className="text-[8px] font-black text-[#17686F] uppercase tracking-[0.4em] block mb-1">Registration Stamp</label>
                      <p className="text-[12px] font-bold tracking-tight text-white">
                        {new Date(client.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).toUpperCase()}
                      </p>
                    </div>
                </div>
             </div>
          </CardContent>
        </Card>

        {/* ROW 3: MAIN HISTORY TABLE */}
        <ClientHistoryPipeline data={pipelineData} />

      </div>
    </div>
  )
}

