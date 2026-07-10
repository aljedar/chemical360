"use client"

import { DataTable } from "../../enquiries/data-table"
import { getColumns, JournalEntryRow } from "./columns"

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
  const columns = getColumns({ accounts, clients, suppliers, invoices, bills })

  return (
    <DataTable 
      columns={columns} 
      data={entries} 
      filterColumn="description" 
      searchPlaceholder="Search journal entries..." 
    />
  )
}
