"use client"

import { ColumnDef } from "@tanstack/react-table"
import { Hash, AlignLeft, Layers, Tag, CheckCircle2, XCircle, Eye, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { EditAccountDialog } from "@/components/accounts/edit-account-dialog"
import { deleteLedgerAccount, restoreLedgerAccount } from "@/app/actions/accounting"
import { toast } from "sonner"
import { RotateCcw } from "lucide-react"
import { CRMQuickViewSheet } from "@/components/accounts/crm-quick-view-sheet"

export type LedgerAccountRow = {
  id: string
  accountNumber: string
  name: string
  type: string
  subType: string | null
  isActive: boolean
  isControlAccount: boolean
  balance: number
  crmCode?: string | null
  crmType?: "CLIENT" | "SUPPLIER" | null
  crmId?: string | null
}

export const columns: ColumnDef<LedgerAccountRow>[] = [
  {
    accessorKey: "accountNumber",
    header: "Account Code",
    cell: ({ row }) => {
      return (
        <div className="flex items-center gap-3 py-1 min-w-[140px]">
          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 font-black shadow-sm group-hover:scale-110 transition-transform shrink-0">
            <Hash className="h-4 w-4" />
          </div>
          <span className="text-[13px] font-black text-[#1D3534] tracking-tight">{row.original.accountNumber}</span>
        </div>
      )
    },
  },
  {
    accessorKey: "name",
    header: "Account Name",
    accessorFn: (row) => `${row.name} ${row.crmCode || ""}`,
    cell: ({ row }) => {
      const isSubLedger = row.original.accountNumber.length > 4;
      return (
        <div className={`flex items-center gap-3 py-1 min-w-[200px] ${isSubLedger ? 'ml-8' : ''}`}>
          <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 border ${isSubLedger ? 'bg-slate-50 text-slate-400 border-slate-100' : 'bg-[#17686F]/10 text-[#17686F] border-[#17686F]/10'}`}>
            <AlignLeft className="h-4 w-4" />
          </div>
          <div className="flex-1 leading-tight py-1">
            <span className={`text-[13px] align-middle ${isSubLedger ? 'font-semibold text-slate-500' : 'font-bold text-[#2D3436]'}`}>
              {row.original.name}
            </span>
            {row.original.crmId && row.original.crmType && row.original.crmCode && (
              <span className="inline-block align-middle ml-1">
                <CRMQuickViewSheet 
                  crmId={row.original.crmId} 
                  crmType={row.original.crmType} 
                  triggerCode={row.original.crmCode} 
                />
              </span>
            )}
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "type",
    header: "Primary Type",
    cell: ({ row }) => {
      const type = row.original.type
      let colorClass = "bg-slate-100 text-slate-600"
      if (type === "ASSET") colorClass = "bg-blue-50 text-blue-600 border-blue-200"
      if (type === "LIABILITY") colorClass = "bg-orange-50 text-orange-600 border-orange-200"
      if (type === "EQUITY") colorClass = "bg-purple-50 text-purple-600 border-purple-200"
      if (type === "REVENUE") colorClass = "bg-emerald-50 text-emerald-600 border-emerald-200"
      if (type === "EXPENSE") colorClass = "bg-rose-50 text-rose-600 border-rose-200"
      
      return (
        <div className="flex items-center gap-2 py-1">
          <div className={`px-3 py-1 rounded-xl text-[10px] font-black tracking-widest uppercase border ${colorClass} flex items-center gap-1.5`}>
            <Layers className="h-3 w-3" />
            {type}
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "subType",
    header: "Classification",
    cell: ({ row }) => {
      const subType = row.original.subType
      if (!subType) return <span className="text-slate-300 text-xs font-bold">—</span>
      return (
        <div className="flex items-center gap-2 py-1">
          <div className="px-2.5 py-1 rounded-xl bg-slate-50 border border-slate-100 text-[10px] font-bold tracking-widest uppercase text-slate-500 flex items-center gap-1.5">
            <Tag className="h-3 w-3 opacity-50" />
            {subType.replace(/_/g, " ")}
          </div>
        </div>
      )
    },
  },
  {
    accessorKey: "isActive",
    header: "Status",
    cell: ({ row }) => {
      const isActive = row.original.isActive
      return (
        <div className="flex items-center gap-2 py-1">
          {isActive ? (
             <div className="flex items-center gap-1.5 text-emerald-600 text-[11px] font-black uppercase tracking-widest">
               <CheckCircle2 className="h-4 w-4" /> Active
             </div>
          ) : (
             <div className="flex items-center gap-1.5 text-rose-500 text-[11px] font-black uppercase tracking-widest">
               <XCircle className="h-4 w-4" /> Inactive
             </div>
          )}
        </div>
      )
    },
  },
  {
    accessorKey: "balance",
    header: () => <div className="text-right">Balance (AED)</div>,
    cell: ({ row }) => {
      const balance = row.original.balance
      const formatted = balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      const isNegative = balance < 0
      return (
        <div className={`text-right py-1 text-[13px] font-bold ${isNegative ? 'text-rose-500' : 'text-[#1D3534]'}`}>
          {formatted}
        </div>
      )
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const account = row.original

      return (
        <div className="flex items-center justify-end gap-2 pr-4">
          <Link href={`/dashboard/accounts/chart/${account.id}`}>
            <Button variant="ghost" size="icon" className="h-8 w-8 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg transition-colors" title="View Ledger">
              <Eye className="h-4 w-4" />
            </Button>
          </Link>

          <EditAccountDialog account={account} />

          {!account.isActive && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-blue-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
              title="Restore Account"
              onClick={async () => {
                if (confirm(`Are you sure you want to restore account ${account.accountNumber}?`)) {
                  const res = await restoreLedgerAccount(account.id);
                  if (res.success) {
                    toast.success("Account restored successfully.");
                  } else {
                    toast.error(res.error || "Failed to process request");
                  }
                }
              }}
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          )}

          {!account.isControlAccount && account.isActive && (
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
              title="Delete/Deactivate Account"
              onClick={async () => {
                if (confirm(`Are you sure you want to delete or deactivate account ${account.accountNumber}?`)) {
                  const res = await deleteLedgerAccount(account.id);
                  if (res.success) {
                    if (res.deactivated) {
                      toast.success("Account deactivated (it contains transaction history).");
                    } else {
                      toast.success("Account deleted successfully.");
                    }
                  } else {
                    toast.error(res.error || "Failed to process request");
                  }
                }
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      )
    },
  },
]
