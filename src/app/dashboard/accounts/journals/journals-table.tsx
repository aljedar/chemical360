"use client"

import * as React from "react"
import { DataTable } from "../../enquiries/data-table"
import { getColumns, JournalEntryRow } from "./columns"

import { CreateJournalDialog } from "@/components/accounts/create-journal-dialog"

export function JournalsTable({
  entries,
  accounts,
  clients,
  suppliers,
  invoices,
  bills
}: {
  entries: any[]
  accounts: any[]
  clients: any[]
  suppliers: any[]
  invoices: any[]
  bills: any[]
}) {
  const [editingJournal, setEditingJournal] = React.useState<any | null>(null)

  const columns = React.useMemo(
    () => getColumns({ 
      accounts, 
      clients, 
      suppliers, 
      invoices, 
      bills,
      onEdit: (entry) => setEditingJournal(entry)
    }),
    [accounts, clients, suppliers, invoices, bills]
  )

  return (
    <>
      <DataTable 
        columns={columns} 
        data={entries} 
        filterColumn="description" 
        searchPlaceholder="Search journal entries..." 
      />

      {editingJournal && (
        <CreateJournalDialog 
          open={true}
          onOpenChange={(isOpen) => {
            if (!isOpen) setEditingJournal(null)
          }}
          accounts={accounts}
          clients={clients}
          suppliers={suppliers}
          invoices={invoices}
          bills={bills}
          initialData={editingJournal}
        />
      )}
    </>
  )
}
