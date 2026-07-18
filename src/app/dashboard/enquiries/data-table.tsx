"use client"

import * as React from "react"
import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Search as SearchIcon } from "lucide-react"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  filterColumn?: string
  searchPlaceholder?: string
  externalSearch?: string
  onExternalSearch?: (value: string) => void
  hideInternalSearch?: boolean
  meta?: any
}

export function DataTable<TData, TValue>({
  columns,
  data,
  filterColumn = "enquiryNumber",
  searchPlaceholder = "Search records...",
  externalSearch,
  onExternalSearch,
  hideInternalSearch = false,
  meta
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [globalFilter, setGlobalFilter] = React.useState("")

  React.useEffect(() => {
    if (externalSearch !== undefined) {
      setGlobalFilter(externalSearch)
    }
  }, [externalSearch])

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onGlobalFilterChange: setGlobalFilter,
    state: {
      sorting,
      columnFilters,
      globalFilter,
    },
    meta,
  })

  return (
    <div className="bg-white">
      {/* SEARCH BAR */}
      {!hideInternalSearch && (
        <div className="px-4 md:px-6 py-4 md:py-6">
          <div className="w-full max-w-md relative group">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300 group-focus-within:text-[#17686F] transition-colors" />
            <Input
              placeholder={searchPlaceholder}
              value={table.getState().globalFilter ?? ""}
              onChange={(event) => table.setGlobalFilter(event.target.value)}
              className="w-full pl-12 pr-4 py-3 bg-white border border-slate-100 rounded-2xl text-sm font-medium focus-visible:ring-4 focus-visible:ring-[#17686F]/5 focus-visible:border-[#17686F]/40 transition-all shadow-sm h-12"
            />
          </div>
        </div>
      )}

      <div className="overflow-x-auto overflow-y-hidden">
        <Table className="w-full min-w-full">
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent border-b border-slate-50 h-14">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id} className="text-[#636E72] font-black uppercase text-[10px] tracking-[0.2em] h-14 px-1 md:px-2 bg-white whitespace-normal">
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => {
                const isParentAccount = 
                  row.original && 
                  (row.original as any).accountNumber !== undefined && 
                  (row.original as any).parentId === null;
                
                const highlightClass = isParentAccount 
                  ? "bg-[#17686F]/5 hover:bg-[#17686F]/10 font-bold" 
                  : "";

                return (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={`hover:bg-[#F8F9FA] transition-colors border-b border-slate-50 group h-16 md:h-20 ${highlightClass}`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id} className="px-1 md:px-2 text-[12px] md:text-[13px] font-medium text-[#2D3436] whitespace-normal max-w-[300px]">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-40 md:h-60 text-center">
                   <div className="flex flex-col items-center gap-4">
                      <p className="text-[11px] font-black text-slate-300 tracking-widest uppercase">No records detected</p>
                   </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* PAGINATION */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-4 py-5 border-t border-slate-50">
        <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Page <span className="text-[#17686F]">{table.getState().pagination.pageIndex + 1}</span> of <span className="text-slate-900">{table.getPageCount() || 1}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            className="rounded-xl h-10 px-4 border-slate-100 bg-white text-slate-500 hover:text-[#17686F] hover:border-[#17686F]/30 hover:bg-white transition-all disabled:opacity-30 shadow-sm font-bold uppercase text-[10px] tracking-widest"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-4 w-4 mr-1" /> Prev
          </Button>
          <Button
            variant="outline"
            className="rounded-xl h-10 px-4 border-slate-100 bg-white text-slate-500 hover:text-[#17686F] hover:border-[#17686F]/30 hover:bg-white transition-all disabled:opacity-30 shadow-sm font-bold uppercase text-[10px] tracking-widest"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            Next <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </div>
    </div>
  )
}
