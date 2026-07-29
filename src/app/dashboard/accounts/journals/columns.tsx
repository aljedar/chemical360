"use client"

import { useState } from "react"
import { ColumnDef } from "@tanstack/react-table"
import { FileText, AlignLeft, Calendar, Hash, Tag, Activity, Trash2, Loader2, RotateCcw, Edit2, Copy } from "lucide-react"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import { deleteJournalEntry, reverseJournalEntry } from "@/app/actions/accounting"
import { CreateJournalDialog } from "@/components/accounts/create-journal-dialog"

export type JournalEntryRow = {
  id: string
  reference: string | null
  description: string
  status: string
  date: Date
  lines: {
    id: string
    debit: number
    credit: number
    description: string | null
    account: { name: string; accountNumber: string } | null
  }[]
  paymentReceipt?: { reference: string | null, dueDate: Date | null, notes: string | null } | null
  vendorPayment?: { reference: string | null, dueDate: Date | null, notes: string | null } | null
}

export const getColumns = (options: {
  accounts: any[],
  clients?: any[],
  suppliers?: any[],
  invoices?: any[],
  bills?: any[],
  onEdit?: (entry: any) => void
}): ColumnDef<JournalEntryRow>[] => [
  {
    accessorKey: "date",
    header: "Date",
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3 py-1 min-w-[120px]">
          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 font-black shadow-sm group-hover:scale-110 transition-transform shrink-0">
            <Calendar className="h-4 w-4" />
          </div>
          <span className="text-[12px] font-black text-[#1D3534] tracking-tight">
            {new Date(row.original.date).toLocaleDateString()}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "reference",
    header: "Reference",
    cell: ({ row }) => {
      const ref = row.original.reference
      return (
        <div className="flex items-center gap-2 py-1">
          {ref ? (
            <div className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold tracking-widest uppercase text-slate-500 flex items-center gap-1.5">
              <Hash className="h-3 w-3 opacity-50" />
              {ref}
            </div>
          ) : (
            <span className="text-slate-300 text-xs font-bold">—</span>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "description",
    header: "Description",
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3 py-1 min-w-[200px] max-w-[400px]">
          <span className="font-bold text-[13px] text-[#2D3436] whitespace-normal break-words">{row.original.description}</span>
        </div>
      )
    },
  },
  {
    id: "amount",
    header: "Amount",
    cell: ({ row }) => {
      const totalDebit = row.original.lines.reduce((sum, line) => sum + line.debit, 0)
      return (
        <div className="flex items-center gap-2 py-1">
          <span className="font-black text-[13px] text-[#17686F] uppercase tracking-widest">
            AED {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.original.status
      let colorClass = "bg-slate-100 text-slate-600"
      if (status === "POSTED") colorClass = "bg-emerald-50 text-emerald-600 border-emerald-200"
      if (status === "DRAFT") colorClass = "bg-orange-50 text-orange-600 border-orange-200"
      if (status === "VOIDED") colorClass = "bg-rose-50 text-rose-600 border-rose-200"
      
      return (
        <div className="flex items-center gap-2 py-1">
          <div className={`px-3 py-1 rounded-xl text-[10px] font-black tracking-widest uppercase border ${colorClass} flex items-center gap-1.5`}>
            <Activity className="h-3 w-3" />
            {status}
          </div>
        </div>
      )
    },
  },
  {
    id: "lines",
    header: "Journal Lines",
    cell: ({ row }) => {
      return <JournalLinesSplitup lines={row.original.lines} />
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const entryId = row.original.id;
      const status = row.original.status;
      return <JournalActions id={entryId} status={status} options={options} initialData={row.original} />;
    },
  },
]

function JournalLinesSplitup({ lines }: { lines: JournalEntryRow["lines"] }) {
  const [open, setOpen] = useState(false)
  const totalDebit = lines.reduce((s, l) => s + l.debit, 0)

  return (
    <div className="py-1 min-w-[260px]">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 text-[11px] font-black text-slate-500 hover:text-[#17686F] transition-colors group"
      >
        <span className="font-mono text-[#17686F]">
          AED {totalDebit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
        <span className="text-[10px] text-slate-400 group-hover:text-[#17686F]">
          {open ? "▲" : "▼"} {lines.length} lines
        </span>
      </button>

      {open && (
        <div className="mt-2 rounded-xl border border-slate-100 overflow-hidden text-[11px]">
          <div className="grid grid-cols-[1fr_auto_auto] bg-slate-50 px-3 py-1.5 border-b border-slate-100">
            <span className="font-black text-[9px] uppercase tracking-widest text-slate-400">Account</span>
            <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right pr-4">Debit</span>
            <span className="font-black text-[9px] uppercase tracking-widest text-slate-400 text-right">Credit</span>
          </div>
          {lines.map((line, i) => (
            <div key={line.id ?? i} className="grid grid-cols-[1fr_auto_auto] items-center px-3 py-2 border-b border-slate-50 last:border-0 hover:bg-slate-50/50">
              <div>
                <span className="font-bold text-slate-700">
                  {line.account?.name ?? "—"}
                </span>
                {line.description && (
                  <p className="text-[10px] text-slate-400 mt-0.5">{line.description}</p>
                )}
              </div>
              <div className="text-right pr-4 font-mono font-bold text-slate-700 min-w-[90px]">
                {line.debit > 0 ? (
                  <span className="text-sky-700">
                    {line.debit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                ) : <span className="text-slate-300">—</span>}
              </div>
              <div className="text-right font-mono font-bold text-slate-700 min-w-[90px]">
                {line.credit > 0 ? (
                  <span className="text-emerald-600">
                    {line.credit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                ) : <span className="text-slate-300">—</span>}
              </div>
            </div>
          ))}
          <div className="grid grid-cols-[1fr_auto_auto] px-3 py-2 bg-slate-50 border-t border-slate-200 font-black text-[11px]">
            <span className="text-slate-500 uppercase tracking-widest text-[9px] self-center">Total</span>
            <span className="text-right pr-4 font-mono text-sky-700 min-w-[90px]">
              {lines.reduce((s, l) => s + l.debit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-right font-mono text-emerald-600 min-w-[90px]">
              {lines.reduce((s, l) => s + l.credit, 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

function JournalActions({ id, status, options, initialData, onEdit }: { id: string, status: string, options: any, initialData: any, onEdit?: (entry: any) => void }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [isReversing, setIsReversing] = useState(false);

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this journal entry? This will permanently remove it.")) return;
    
    setIsDeleting(true);
    try {
      const res = await deleteJournalEntry(id);
      if (res?.success) {
        toast.success("Journal entry deleted successfully");
      } else {
        toast.error(res?.error || "Failed to delete journal entry");
      }
    } catch (e) {
      toast.error("Failed to delete journal entry");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleReverse = async () => {
    if (!confirm("Are you sure you want to reverse this POSTED journal entry?")) return;

    setIsReversing(true);
    try {
      const res = await reverseJournalEntry(id);
      if (res?.success) {
        toast.success("Journal entry reversed successfully");
      } else {
        toast.error(res?.error || "Failed to reverse journal entry");
      }
    } catch (e) {
      toast.error("Failed to reverse journal entry");
    } finally {
      setIsReversing(false);
    }
  };

  return (
    <div className="flex items-center justify-end gap-2">
      <CreateJournalDialog 
        accounts={options.accounts}
        clients={options.clients}
        suppliers={options.suppliers}
        invoices={options.invoices}
        bills={options.bills}
        initialData={initialData}
        isDuplicate={true}
        triggerButton={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            title="Duplicate Entry"
            className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 transition-colors"
          >
            <Copy className="h-4 w-4" />
          </Button>
        }
      />
      {onEdit ? (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Edit Entry"
          onClick={() => onEdit(initialData)}
          className="h-8 w-8 text-sky-500 hover:text-sky-600 hover:bg-sky-50 transition-colors"
        >
          <Edit2 className="h-4 w-4" />
        </Button>
      ) : (
        <CreateJournalDialog 
          accounts={options.accounts}
          clients={options.clients}
          suppliers={options.suppliers}
          invoices={options.invoices}
          bills={options.bills}
          initialData={initialData}
          triggerButton={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Edit Entry"
              className="h-8 w-8 text-sky-500 hover:text-sky-600 hover:bg-sky-50 transition-colors"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
          }
        />
      )}
      {status === "POSTED" && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={handleReverse}
          disabled={isReversing}
          title="Reverse Entry"
          className="h-8 w-8 text-amber-500 hover:text-amber-600 hover:bg-amber-50 transition-colors"
        >
          {isReversing ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCcw className="h-4 w-4" />}
        </Button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={handleDelete}
        disabled={isDeleting}
        title="Delete Entry"
        className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
      >
        {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
      </Button>
    </div>
  );
}

