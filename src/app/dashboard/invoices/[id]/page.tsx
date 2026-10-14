import { ActivityTimeline } from "@/components/ui/ActivityTimeline"
/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
export const dynamic = "force-dynamic"
import { notFound } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { getInvoice } from "@/app/actions/invoice"
import { ArrowLeft, CreditCard, BookOpen, CheckCircle, Clock, AlertCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { TaxInvoiceView } from "@/components/documents/tax-invoice-view"
import { ProformaInvoiceView } from "@/components/documents/proforma-invoice-view"
import { RecordPaymentDialog } from "@/components/accounts/record-payment-dialog"
import { Receipt } from "lucide-react"
import { MarkSentButton } from "@/components/invoices/mark-sent-button"
import { ReviseProformaDialog } from "@/components/invoices/revise-proforma-dialog"
import { ApproveProformaButton } from "@/components/invoices/approve-proforma-button"
import { format } from "date-fns"
import { SignDocumentDialog } from "@/components/documents/sign-document-dialog"
import { signInvoice } from "@/app/actions/invoice"
import { ReviseInvoiceDialog } from "@/components/documents/revise-invoice-dialog"
import { EditTaxInvoiceDialog } from "@/components/invoices/edit-tax-invoice-dialog"
import { IssueCreditNoteDialog } from "@/components/documents/issue-credit-note-dialog"
import { ReceiptVoucherDialog } from "@/components/documents/receipt-voucher-dialog"

export default async function InvoiceDetailPage({ params }: { params: { id: string } }) {
  const invoice = await getInvoice(params.id)

  const admins = await prisma.user.findMany({
    where: { role: "ADMIN" },
    select: { id: true, name: true, email: true }
  })

  if (!invoice) {
    notFound()
  }

  const isTax = invoice.type === "TAX"
  const isProforma = invoice.type === "PROFORMA"
  
  // ── Allow payment recording for any unpaid TAX invoice (DRAFT/ISSUED/SENT/PARTIAL) ──
  const canRecordPayment = isTax && invoice.amount > (invoice.amountPaid ?? 0)

  // ── Fetch linked accounts for payment dialog ──────────────────────────────
  const accounts = canRecordPayment ? await prisma.ledgerAccount.findMany({
    where: { subType: { in: ["CASH", "BANK", "CURRENT_ASSET"] } },
    select: { id: true, name: true, accountNumber: true, subType: true },
    orderBy: { accountNumber: 'asc' }
  }) : []

  // ── Fetch linked journal entry ────────────────────────────────────────────
  const journalEntry = await prisma.journalEntry.findFirst({
    where: {
      OR: [
        { sourceId: invoice.id },
        { reference: invoice.invoiceNumber }
      ]
    },
    include: {
      lines: {
        include: {
          account: { select: { name: true, accountNumber: true } }
        },
        orderBy: [{ debit: 'desc' }, { credit: 'desc' }]
      }
    }
  })

  // ── Payments come from getInvoice (invoice.payments) ─────────────────────
  const payments = (invoice as any).payments ?? []

  const totalPaid   = invoice.amountPaid ?? 0
  const outstanding = invoice.amount - totalPaid

  async function handleSign(data: { authorizedByName: string; authorizedBySignature: string }) {
    "use server"
    return await signInvoice(invoice!.id, data)
  }

  async function handleRevise() {
    "use server"
    return { success: false, error: "Use dedicated Revise button" }
  }

  return (
    <div className="space-y-8 py-4">
      {/* ── Header ── */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-8">
          <Link href={isTax ? "/dashboard/invoices?tab=tax-invoices" : "/dashboard/invoices?tab=proforma-invoices"} className="h-12 w-12 flex items-center justify-center bg-white border border-[#17686F]/20 shadow-xl shadow-slate-200/40 rounded-2xl hover:translate-x-1 hover:translate-y-1 hover:shadow-[#17686F]/10 transition-all duration-200 ease-out group active:scale-95">
            <ArrowLeft className="h-5 w-5 text-[#17686F] group-hover:text-[#125358] transition-colors" />
          </Link>
          <div className="space-y-4">
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 uppercase leading-none mb-1">
               {isTax ? "Tax Invoice Audit" : "Proforma Invoice Audit"}
            </h1>
            <div className="flex items-center gap-4">
                <div className="h-[3px] w-12 bg-[#17686F]" />
                <p className="text-slate-400 text-[11px] font-black uppercase tracking-[0.4em]">
                   {invoice.invoiceNumber} {"//"}  {invoice.type} RECORD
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
          {invoice.status !== "SUPERSEDED" && invoice.status !== "REVISED" && (
            <>
              {invoice.amountPaid > 0 && isTax ? (
                <IssueCreditNoteDialog invoice={invoice} />
              ) : invoice.status === "ISSUED" || invoice.status === "APPROVED" || invoice.status === "SENT" ? (
                <EditTaxInvoiceDialog 
                  invoice={invoice} 
                  admins={admins}
                  customTrigger={
                    <Button variant="outline" className="gap-2 border-amber-200 text-amber-700 bg-amber-50 hover:bg-amber-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
                      <RotateCcw className="h-4 w-4" /> Revise
                    </Button>
                  }
                />
              ) : (
                <>
                  <EditTaxInvoiceDialog 
                    invoice={invoice} 
                    admins={admins}
                    customTrigger={
                      <Button variant="outline" className="gap-2 border-slate-200 text-slate-700 bg-slate-50 hover:bg-slate-100 font-bold uppercase tracking-widest text-[11px] h-11 px-6 rounded-xl transition-colors">
                        <RotateCcw className="h-4 w-4" /> Edit
                      </Button>
                    }
                  />
                  <SignDocumentDialog 
                    documentType="Invoice"
                    admins={admins}
                    documentNumber={invoice.invoiceNumber}
                    currentName={invoice.authorizedByName || undefined}
                    currentSignature={invoice.authorizedBySignature || undefined}
                    status={invoice.status}
                    revision={invoice.revision}
                    onSign={handleSign}
                    onRevise={handleRevise}
                  />
                </>
              )}
            </>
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

      {/* ── Financial summary strip ── */}
      {isTax && (
        <div className="print:hidden grid grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-slate-50 flex items-center justify-center">
              <BookOpen className="h-5 w-5 text-slate-400" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Invoice Total</p>
              <p className="text-lg font-black text-slate-900 font-mono">{(invoice as any).currency || "AED"} {invoice.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-100 shadow-sm p-5 flex items-center gap-4">
            <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center">
              <CheckCircle className="h-5 w-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500">Amount Paid</p>
              <p className="text-lg font-black text-emerald-700 font-mono">{(invoice as any).currency || "AED"} {totalPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
          <div className={`bg-white rounded-2xl border shadow-sm p-5 flex items-center gap-4 ${outstanding > 0 ? "border-red-100" : "border-slate-100"}`}>
            <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${outstanding > 0 ? "bg-red-50" : "bg-slate-50"}`}>
              {outstanding > 0
                ? <AlertCircle className="h-5 w-5 text-red-400" />
                : <CheckCircle className="h-5 w-5 text-emerald-500" />}
            </div>
            <div>
              <p className={`text-[10px] font-black uppercase tracking-widest ${outstanding > 0 ? "text-red-400" : "text-slate-400"}`}>Outstanding</p>
              <p className={`text-lg font-black font-mono ${outstanding > 0 ? "text-red-600" : "text-slate-400"}`}>
                {(invoice as any).currency || "AED"} {outstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Invoice document & Sidebar ── */}
      <div className="print:m-0 grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6 items-start w-full">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-4xl">
            {isTax ? (
                <TaxInvoiceView invoice={invoice} />
            ) : (
                <ProformaInvoiceView invoice={invoice} />
            )}
          </div>
        </div>

        {/* Sidebar Warnings/Info */}
        <div className="print:hidden w-full space-y-4 lg:sticky lg:top-6">
          {isTax && !journalEntry && (
            <div className="bg-amber-50/80 backdrop-blur-xl border border-amber-200 rounded-3xl p-5 shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-amber-600">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span className="text-[10px] font-black uppercase tracking-widest leading-none">Accounting Alert</span>
              </div>
              <p className="text-[11px] text-amber-800 font-bold leading-normal">
                No accounting journal has been generated for this invoice yet.
              </p>
              <p className="text-[10px] text-amber-700/90 leading-normal">
                {invoice.status === "DRAFT" 
                  ? "Mark the invoice as Sent to auto-generate the journal entry."
                  : "The journal will be generated automatically when the invoice is posted."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* ── Payment History panel ── */}
      {isTax && payments.length > 0 && (
        <div className="print:hidden bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
            <CreditCard className="h-4 w-4 text-[#17686F]" />
            <h2 className="font-black text-sm uppercase tracking-widest text-slate-700">Payment History</h2>
            <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-slate-400">{payments.length} receipt{payments.length !== 1 ? "s" : ""}</span>
          </div>
          <div className="divide-y divide-slate-50">
            {payments.map((p: any) => (
              <div key={p.id} className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-4 px-6 py-4 hover:bg-slate-50/50 transition-colors">
                <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                  <CheckCircle className="h-4 w-4 text-emerald-500" />
                </div>
                <div className="space-y-0.5">
                  <p className="font-semibold text-slate-800 text-[13px]">{p.receiptNumber}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{format(new Date(p.date), "dd MMM yyyy")}</p>
                </div>
                <div className="px-3 py-1 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold text-slate-500">
                  {p.paymentMode}
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#1D3534] text-[13px] font-mono">{(invoice as any).currency || "AED"} {p.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                </div>
                <div className="flex justify-end">
                  <ReceiptVoucherDialog receiptId={p.id} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Journal entries view ── */}
      {isTax && journalEntry && (
        <div className="print:hidden bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
            <BookOpen className="h-4 w-4 text-[#17686F]" />
            <h2 className="font-black text-sm uppercase tracking-widest text-slate-700">Journal Entry</h2>
            <span className="ml-auto font-mono text-[10px] font-black text-slate-400">{journalEntry.reference}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 text-[10px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-100">
                  <th className="px-6 py-3">Account</th>
                  <th className="text-right px-4 py-3 w-32">Debit (AED)</th>
                  <th className="text-right px-6 py-3 w-32">Credit (AED)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {journalEntry.lines.map((line: any) => (
                  <tr key={line.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-3">
                      <p className="font-semibold text-slate-800">{line.account?.name ?? "—"}</p>
                      <p className="text-[9px] text-slate-400 font-mono">{line.account?.accountNumber}</p>
                      {line.description && <p className="text-[9px] text-slate-400 mt-0.5 italic">{line.description}</p>}
                    </td>
                    <td className="text-right px-4 py-3 font-mono font-bold text-sky-700">
                      {line.debit > 0 ? line.debit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                    </td>
                    <td className="text-right px-6 py-3 font-mono font-bold text-emerald-600">
                      {line.credit > 0 ? line.credit.toLocaleString(undefined, { minimumFractionDigits: 2 }) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50">
                  <td className="px-6 py-3 font-black text-[9px] uppercase tracking-widest text-slate-500">Totals</td>
                  <td className="text-right px-4 py-3 font-mono font-black text-sky-700">
                    {journalEntry.lines.reduce((s: number, l: any) => s + l.debit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="text-right px-6 py-3 font-mono font-black text-emerald-600">
                    {journalEntry.lines.reduce((s: number, l: any) => s + l.credit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="px-6 py-3 border-t border-slate-50 bg-slate-50/40 flex items-center gap-6 text-[9px] text-slate-400 font-medium">
            <span>Source: <span className="font-black text-slate-600 uppercase">{journalEntry.sourceType}</span></span>
            <span>Status: <span className="font-black text-slate-600 uppercase">{journalEntry.status}</span></span>
            <span>Date: <span className="font-black text-slate-600">{format(new Date(journalEntry.date), "dd MMM yyyy")}</span></span>
          </div>
        </div>
      )}
      {/* ── Activity Timeline ── */}
      <div className="print:hidden mt-8">
        <ActivityTimeline entityId={invoice.id} />
      </div>
    </div>
  )
}
