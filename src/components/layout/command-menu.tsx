"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { Command } from "cmdk"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import { Search, Home, Users, Briefcase, FileText, Settings, X } from "lucide-react"
import { cn } from "@/lib/utils"

export function CommandMenu({ open, setOpen }: { open: boolean, setOpen: (open: boolean) => void }) {
  const router = useRouter()

  React.useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        setOpen(!open)
      }
    }
    document.addEventListener("keydown", down)
    return () => document.removeEventListener("keydown", down)
  }, [open, setOpen])

  const runCommand = React.useCallback((command: () => void) => {
    setOpen(false)
    command()
  }, [setOpen])

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="p-0 overflow-hidden shadow-2xl bg-white/80 backdrop-blur-xl border-slate-200/50 sm:max-w-[600px] rounded-3xl">
        <Command className="w-full flex flex-col overflow-hidden bg-transparent text-slate-900">
          <div className="flex items-center border-b border-slate-200/50 px-4">
            <Search className="mr-3 h-5 w-5 text-slate-400 shrink-0" />
            <Command.Input 
              placeholder="Search clients, job orders, invoices..." 
              className="flex h-14 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <Command.List className="max-h-[300px] overflow-y-auto overflow-x-hidden p-2">
            <Command.Empty className="py-6 text-center text-sm text-slate-500">
              No results found.
            </Command.Empty>
            
            <Command.Group heading="Suggestions" className="text-xs font-semibold text-slate-500 px-2 py-1.5">
              <Command.Item 
                value="dashboard"
                onSelect={() => runCommand(() => router.push('/dashboard'))}
                className="relative flex cursor-pointer select-none items-center rounded-xl px-2 py-3 text-sm outline-none aria-selected:bg-[#17686F]/10 aria-selected:text-[#17686F] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors"
              >
                <Home className="mr-3 h-4 w-4" />
                Dashboard Home
              </Command.Item>
              <Command.Item 
                value="clients"
                onSelect={() => runCommand(() => router.push('/dashboard/clients'))}
                className="relative flex cursor-pointer select-none items-center rounded-xl px-2 py-3 text-sm outline-none aria-selected:bg-[#17686F]/10 aria-selected:text-[#17686F] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors"
              >
                <Users className="mr-3 h-4 w-4" />
                Clients & CRM
              </Command.Item>
              <Command.Item 
                value="job orders"
                onSelect={() => runCommand(() => router.push('/dashboard/job-orders'))}
                className="relative flex cursor-pointer select-none items-center rounded-xl px-2 py-3 text-sm outline-none aria-selected:bg-[#17686F]/10 aria-selected:text-[#17686F] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors"
              >
                <Briefcase className="mr-3 h-4 w-4" />
                Job Orders
              </Command.Item>
              <Command.Item 
                value="invoices"
                onSelect={() => runCommand(() => router.push('/dashboard/invoices'))}
                className="relative flex cursor-pointer select-none items-center rounded-xl px-2 py-3 text-sm outline-none aria-selected:bg-[#17686F]/10 aria-selected:text-[#17686F] data-[disabled]:pointer-events-none data-[disabled]:opacity-50 transition-colors"
              >
                <FileText className="mr-3 h-4 w-4" />
                Invoices
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
