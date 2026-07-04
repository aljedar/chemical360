/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { getInvoice } from "@/app/actions/invoice"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"
import { TaxInvoiceView } from "@/components/documents/tax-invoice-view"
import { ProformaInvoiceView } from "@/components/documents/proforma-invoice-view"
import { RecordPaymentDialog } from "@/components/accounts/record-payment-dialog"
import { Receipt } from "lucide-react"
import { MarkSentButton } from "@/components/invoices/mark-sent-button"
import { ReviseProformaDialog } from "@/components/invoices/revise-proforma-dialog"
import { ApproveProformaButton } from "@/components/invoices/approve-proforma-button"

export default async function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const invoice = await getInvoice(params.id)

  if (!invoice) {
    notFound()
  }

  const isTax = invoice.type === "TAX"
  const isProforma = invoice.type === "PROFORMA"
  
  // Prepare data for payment dialog
  const canRecordPayment = (invoice.status === "SENT" || invoice.status === "PARTIAL") && invoice.amount > invoice.amountPaid;
  const accounts = canRecordPayment ? await prisma.ledgerAccount.findMany({
    where: { subType: { in: ["CASH", "BANK", "CURRENT_ASSET"] } },
    select: { id: true, name: true, accountNumber: true, subType: true },
    orderBy: { accountNumber: 'asc' }
  }) : [];

  return (
    <div className="space-y-12 py-4">
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-8">
          <Link href="/dashboard/invoices" className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               {isTax ? "Tax Invoice Audit" : "Proforma Invoice Audit"}
            </h1>
            <div className="flex items-center gap-4">
                <div className="h-[3px] w-12 bg-[#17686F]" />
                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                   {invoice.invoiceNumber} {"//"} {invoice.type} RECORD
                </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {canRecordPayment && (
            <RecordPaymentDialog 
              invoices={[invoice as any]} 
              accounts={accounts} 
              defaultInvoiceId={invoice.id} 
              trigger={
                <button className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-black uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl flex items-center gap-2 border border-emerald-200 transition-colors">
                  <Receipt className="h-4 w-4" />
                  Record Payment
                </button>
              }
            />
          )}
          {invoice.type === "PROFORMA" && invoice.status !== "SUPERSEDED" && (
            <ReviseProformaDialog invoice={invoice} />
          )}
          {(invoice.status === "DRAFT" || invoice.status === "NOT SIGNED") && (
            <MarkSentButton invoiceId={invoice.id} />
          )}
          {invoice.status === "PENDING" && invoice.type === "PROFORMA" && (
            <ApproveProformaButton invoiceId={invoice.id} />
          )}
          <Badge className="rounded-xl bg-background border border-slate-200 text-slate-900 font-black uppercase text-[10px] tracking-widest px-6 py-2.5 shadow-sm">
            {invoice.status}
          </Badge>
        </div>
      </div>

      <div className="print:m-0">
        {isTax ? (
            <TaxInvoiceView invoice={invoice} />
        ) : (
            <ProformaInvoiceView invoice={invoice} />
        )}
      </div>
    </div>
  )
}
