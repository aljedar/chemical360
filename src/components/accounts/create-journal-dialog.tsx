"use client"

import * as React from "react"
import { useForm, useFieldArray } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog"
import { Plus, FileText, Calendar as CalendarIcon, Tag, AlignLeft, Hash, Minus, Trash2, Activity, Loader2 } from "lucide-react"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { createJournalEntry, updateJournalEntry } from "@/app/actions/accounting"
import { toast } from "sonner"
import { cn, sanitizeClientCode } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Check, ChevronsUpDown } from "lucide-react"
import { CRMQuickViewSheet } from "./crm-quick-view-sheet"

const lineSchema = z.object({
  accountId: z.string().min(1, "Account is required"),
  description: z.string().min(1, "Line narration is required"),
  contactId: z.string().optional(),
  invoiceId: z.string().optional(),
  billId: z.string().optional(),
  chequeRef: z.string().optional(),
  chequeDate: z.string().optional(),
  bankName: z.string().optional(),   // Drawer's bank — shown & stored for PDC lines
  debit: z.number().min(0),
  credit: z.number().min(0)
})

const formSchema = z.object({
  date: z.string().min(1, "Date is required"),
  reference: z.string().optional(),
  description: z.string().min(1, "Description is required"),
  lines: z.array(lineSchema).min(2, "At least 2 lines are required")
}).superRefine((data, ctx) => {
  data.lines.forEach((line, index) => {
    if ((line.debit > 0 && line.credit > 0) || (line.debit === 0 && line.credit === 0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Line must have either debit or credit, not both or neither.",
        path: ["lines", index, "debit"]
      });
    }
  });
})

type FormValues = z.infer<typeof formSchema>

export function CreateJournalDialog({ 
  accounts = [],
  clients = [],
  suppliers = [],
  invoices = [],
  bills = [],
  initialData,
  isDuplicate = false,
  triggerButton,
  onSuccess,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange
}: { 
  accounts: { id: string, name: string, accountNumber: string, type: string, parentId: string | null, isControlAccount?: boolean }[],
  clients?: { id: string, name: string, clientCode?: string | null }[],
  suppliers?: { id: string, name: string, supplierCode?: string | null }[],
  invoices?: { id: string, invoiceNumber: string, amount: number, amountPaid: number, clientName: string | null }[],
  bills?: { id: string, billNumber: string, amount: number, amountPaid: number, vendorName: string | null }[],
  initialData?: any,
  isDuplicate?: boolean,
  triggerButton?: React.ReactNode,
  onSuccess?: () => void,
  open?: boolean,
  onOpenChange?: (open: boolean) => void
}) {
  const [internalOpen, setInternalOpen] = React.useState(false)
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen
  const setOpen = (newOpen: boolean) => {
    if (controlledOnOpenChange) controlledOnOpenChange(newOpen)
    setInternalOpen(newOpen)
  }
  const [comboboxStates, setComboboxStates] = React.useState<Record<number, boolean>>({})

  console.log("DIAGNOSTIC - suppliers passed to dialog:", suppliers);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: initialData ? {
      date: initialData.date ? new Date(initialData.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      reference: isDuplicate ? "" : (initialData.reference || ""),
      description: initialData.description || "",
      lines: initialData.lines.map((l: any) => ({
        accountId: l.accountId || "",
        description: l.description || "",
        debit: l.debit || 0,
        credit: l.credit || 0,
        contactId: l.contactId || undefined,
        invoiceId: l.invoiceId || undefined,
        billId: l.billId || undefined,
        chequeRef: (initialData.paymentReceipt?.accountId === l.accountId && initialData.paymentReceipt?.reference) 
          ? initialData.paymentReceipt.reference 
          : (initialData.vendorPayment?.accountId === l.accountId && initialData.vendorPayment?.reference)
          ? initialData.vendorPayment.reference
          : undefined,
        chequeDate: (initialData.paymentReceipt?.accountId === l.accountId && initialData.paymentReceipt?.dueDate)
          ? new Date(initialData.paymentReceipt.dueDate).toISOString().split('T')[0]
          : (initialData.vendorPayment?.accountId === l.accountId && initialData.vendorPayment?.dueDate)
          ? new Date(initialData.vendorPayment.dueDate).toISOString().split('T')[0]
          : undefined,
        bankName: (initialData.paymentReceipt?.accountId === l.accountId && initialData.paymentReceipt?.notes)
          ? initialData.paymentReceipt.notes
          : (initialData.vendorPayment?.accountId === l.accountId && initialData.vendorPayment?.notes)
          ? initialData.vendorPayment.notes
          : undefined,
      }))
    } : {
      date: new Date().toISOString().split('T')[0],
      reference: "",
      description: "",
      lines: [
        { accountId: "", description: "", debit: 0, credit: 0 },
        { accountId: "", description: "", debit: 0, credit: 0 }
      ]
    },
  })

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "lines"
  })

  const watchLines = form.watch("lines")
  const totalDebit = watchLines.reduce((sum, line) => sum + (Number(line.debit) || 0), 0)
  const totalCredit = watchLines.reduce((sum, line) => sum + (Number(line.credit) || 0), 0)
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01

const safeFormatDate = (val: any) => {
  if (!val) return new Date().toISOString().split('T')[0];
  try {
    const d = new Date(val);
    if (isNaN(d.getTime())) return new Date().toISOString().split('T')[0];
    return d.toISOString().split('T')[0];
  } catch {
    return new Date().toISOString().split('T')[0];
  }
};

  const isResetRef = React.useRef<string | boolean>(false);

  React.useEffect(() => {
    if (open) {
      const resetKey = initialData?.id || "new";
      if (isResetRef.current !== resetKey) {
        isResetRef.current = resetKey;
        if (initialData) {
          form.reset({
            date: isDuplicate ? safeFormatDate(new Date()) : safeFormatDate(initialData.date),
            reference: initialData.reference || "",
            description: initialData.description || "",
            lines: (initialData.lines || []).map((l: any) => {
              const acc = accounts.find(a => a.id === l.accountId || (l.account && a.accountNumber === l.account.accountNumber));
              const effectiveAccId = l.accountId || acc?.id || "";

              let contactId = l.contactId || "";
              if (!contactId && acc) {
                if (acc.accountNumber.startsWith("1205") || acc.accountNumber.startsWith("1200")) {
                  const client = clients.find(c => c.clientCode === acc.accountNumber)
                    || clients.find(c => c.name.toLowerCase() === acc.name.toLowerCase());
                  if (client) contactId = client.id;
                } else if (acc.accountNumber.startsWith("2205") || acc.accountNumber.startsWith("2100")) {
                  const supplier = suppliers.find(s => s.supplierCode === acc.accountNumber)
                    || suppliers.find(s => s.name.toLowerCase() === acc.name.toLowerCase());
                  if (supplier) contactId = supplier.id;
                }
              }

              return {
                accountId: effectiveAccId,
                description: l.description || "",
                debit: Number(l.debit) || 0,
                credit: Number(l.credit) || 0,
                contactId: contactId,
                invoiceId: l.invoiceId || "",
                billId: l.billId || "",
                chequeRef: l.chequeRef || (initialData.paymentReceipt?.accountId === effectiveAccId && initialData.paymentReceipt?.reference) || (initialData.vendorPayment?.accountId === effectiveAccId && initialData.vendorPayment?.reference) || "",
                chequeDate: l.chequeDate ? safeFormatDate(l.chequeDate) : (initialData.paymentReceipt?.accountId === effectiveAccId && initialData.paymentReceipt?.dueDate ? safeFormatDate(initialData.paymentReceipt.dueDate) : (initialData.vendorPayment?.accountId === effectiveAccId && initialData.vendorPayment?.dueDate ? safeFormatDate(initialData.vendorPayment.dueDate) : "")),
                bankName: l.bankName || (initialData.paymentReceipt?.accountId === effectiveAccId && initialData.paymentReceipt?.notes) || (initialData.vendorPayment?.accountId === effectiveAccId && initialData.vendorPayment?.notes) || "",
              }
            })
          });
        }
      }
    } else {
      isResetRef.current = false;
    }
  }, [open, initialData])

  const handleAccountSelect = (index: number, accountId: string) => {
    form.setValue(`lines.${index}.accountId`, accountId);
    
    // Auto-resolve contactId if it is a debtor/creditor
    const acc = accounts.find(a => a.id === accountId);
    if (acc) {
      if (acc.accountNumber.startsWith("1205") || acc.accountNumber.startsWith("1200")) {
        const client = clients.find(c => c.clientCode === acc.accountNumber)
          || clients.find(c => c.name.toLowerCase() === acc.name.toLowerCase());
        if (client) {
          form.setValue(`lines.${index}.contactId`, client.id);
        } else {
          form.setValue(`lines.${index}.contactId`, "");
        }
        form.setValue(`lines.${index}.invoiceId`, "");
      } else if (acc.accountNumber.startsWith("2205") || acc.accountNumber.startsWith("2100")) {
        const supplier = suppliers.find(s => s.supplierCode === acc.accountNumber)
          || suppliers.find(s => s.name.toLowerCase() === acc.name.toLowerCase());
        if (supplier) {
          form.setValue(`lines.${index}.contactId`, supplier.id);
        } else {
          form.setValue(`lines.${index}.contactId`, "");
        }
        form.setValue(`lines.${index}.billId`, "");
      } else {
        form.setValue(`lines.${index}.contactId`, "");
        form.setValue(`lines.${index}.invoiceId`, "");
        form.setValue(`lines.${index}.billId`, "");
      }
    }
  };

  // ── Grouped account structure for the selector ───────────────────────────
  // parentAccounts = top-level (parentId === null) that have at least one child → shown as group headers (non-selectable)
  // childAccounts  = accounts that belong to a parent → selectable, shown indented under their group header
  // ungroupedAccounts = top-level accounts with NO children → shown as directly selectable items (no header)
  const childAccounts    = accounts.filter(a => a.parentId !== null)
  const parentIdsUsed    = new Set(childAccounts.map(a => a.parentId))
  const groupedParents   = accounts.filter(a => a.parentId === null && (parentIdsUsed.has(a.id) || a.isControlAccount))
  const ungroupedAccounts = accounts.filter(a => a.parentId === null && !parentIdsUsed.has(a.id) && !a.isControlAccount)

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!isBalanced) {
      toast.error("Debits and Credits must balance!")
      return
    }

    try {
      let res;
      if (initialData?.id && !isDuplicate) {
        res = await updateJournalEntry(initialData.id, {
          date: new Date(values.date),
          reference: values.reference || undefined,
          description: values.description,
          lines: values.lines
        })
      } else {
        res = await createJournalEntry({
          date: new Date(values.date),
          reference: values.reference || undefined,
          description: values.description,
          lines: values.lines
        })
      }

      if (!res.success) {
        toast.error(res.error)
        return
      }

      toast.success(initialData?.id && !isDuplicate ? "Journal Entry updated successfully" : isDuplicate ? "Journal Entry duplicated & posted successfully" : "Journal Entry posted successfully")
      setOpen(false)
      form.reset()
      if (onSuccess) onSuccess()
    } catch (error) {
      toast.error(initialData?.id ? "Failed to update journal entry" : "Failed to create journal entry")
      console.error(error)
    }
  }

  const inputStyle = "rounded-xl h-11 bg-slate-50 border border-slate-200 text-[#1D3534] px-4 focus:ring-[#17686F]/10 focus:border-[#17686F]/30 transition-all font-bold text-xs"

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {triggerButton || (
          <Button className="rounded-xl h-12 bg-[#17686F] hover:bg-[#125359] text-white font-bold uppercase tracking-widest text-[11px] px-8 shadow-lg shadow-[#17686F]/20 flex items-center gap-3 border-0 transition-all">
            <Plus className="h-5 w-5" /> Manual Entry
          </Button>
        )}
      </DialogTrigger>
      <DialogContent 
        className="max-w-4xl bg-white rounded-[2rem] border-none shadow-2xl overflow-hidden p-0 max-h-[90vh] flex flex-col"
        onPointerDownOutside={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
        onFocusOutside={(e) => e.preventDefault()}
      >
        <div className="bg-[#17686F] p-8 text-white relative shrink-0">
           <div className="flex items-center gap-3 mb-2">
              <div className="h-12 w-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                 <FileText className="h-6 w-6 text-emerald-400" />
              </div>
              <div>
                 <h2 className="text-2xl font-black tracking-tight">{initialData?.id ? "Edit Journal Entry" : "Post Journal Entry"}</h2>
                 <p className="text-white/60 text-sm font-medium">{initialData?.id ? "Modify the double-entry transaction" : "Record a manual double-entry transaction"}</p>
              </div>
           </div>
        </div>

        <div className="p-8 bg-slate-50/50 overflow-y-auto flex-1">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="grid grid-cols-3 gap-6 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                <FormField
                  control={form.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <CalendarIcon className="h-3 w-3 text-[#17686F]" /> Date
                      </FormLabel>
                      <FormControl>
                        <Input type="date" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="reference"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <Hash className="h-3 w-3 text-[#17686F]" /> Reference #
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. INV-001" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem className="col-span-3">
                      <FormLabel className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2">
                        <AlignLeft className="h-3 w-3 text-[#17686F]" /> Narration / Description
                      </FormLabel>
                      <FormControl>
                        <Input placeholder="What is this entry for?" className={inputStyle} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="grid grid-cols-12 gap-4 p-4 border-b border-slate-100 bg-slate-50/50 text-[10px] font-black uppercase tracking-widest text-slate-500">
                  <div className="col-span-3">Account</div>
                  <div className="col-span-4">Line Narration</div>
                  <div className="col-span-2 text-right">Debit</div>
                  <div className="col-span-2 text-right">Credit</div>
                  <div className="col-span-1"></div>
                </div>

                <div className="p-4 space-y-3">
                  {fields.map((field, index) => {
                    const lineAccountId = watchLines[index]?.accountId;
                    const acc = accounts.find(a => a.id === lineAccountId);
                    // Name-based PDC detection — works for any account number (e.g. 1105, 1203)
                    const isPDCLine  = acc?.name?.toLowerCase().includes('pdc') ?? false;
                    const isDebtor   = (acc?.accountNumber.startsWith("1205") || acc?.accountNumber.startsWith("1200")) ?? false;
                    const isCreditor = (acc?.accountNumber.startsWith("2205") || acc?.accountNumber.startsWith("2100")) ?? false;
                    // isBankOrPDC: original number-based list PLUS name-based PDC check
                    const isBankOrPDC = ["1201", "1202", "1203", "2103"].some(prefix => acc?.accountNumber.startsWith(prefix))
                      || isPDCLine;
                    const client = clients.find(c => c.id === watchLines[index]?.contactId)
                      || (acc && (clients.find(c => c.clientCode === acc.accountNumber) || clients.find(c => c.name.toLowerCase() === acc.name.toLowerCase())));
                    const selectedClientId = client?.id;

                    const supplier = suppliers.find(s => s.id === watchLines[index]?.contactId)
                      || (acc && (suppliers.find(s => s.supplierCode === acc.accountNumber) || suppliers.find(s => s.name.toLowerCase() === acc.name.toLowerCase())));
                    const selectedVendorId = supplier?.id;

                    return (
                    <div key={field.id} className="space-y-2 border-b border-slate-100 pb-4 mb-4 last:border-0 last:pb-0 last:mb-0">
                      <div className="grid grid-cols-12 gap-4 items-center">
                        <div className="col-span-3">
                          <FormField
                            control={form.control}
                            name={`lines.${index}.accountId`}
                            render={({ field }) => (
                              <Popover 
                                open={comboboxStates[index] || false} 
                                onOpenChange={(isOpen) => setComboboxStates(prev => ({ ...prev, [index]: isOpen }))}
                              >
                                <PopoverTrigger asChild>
                                  <FormControl>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      role="combobox"
                                      aria-expanded={comboboxStates[index] || false}
                                      className={cn(
                                        "justify-between w-full rounded-xl h-12 bg-white border border-slate-100 text-[#1D3534] px-4 hover:bg-slate-50 font-bold text-xs truncate",
                                        !field.value && "text-slate-400 font-normal"
                                      )}
                                    >
                                      {field.value
                                        ? (() => {
                                            const c = accounts.find((cat) => cat.id === field.value);
                                            return c ? `${c.accountNumber} — ${c.name}` : "Select account";
                                          })()
                                        : "Select account..."}
                                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                  </FormControl>
                                </PopoverTrigger>
                                <PopoverContent className="w-[450px] p-0 rounded-xl border border-slate-100 shadow-xl bg-white z-[100]" align="start">
                                  <Command filter={(value, search) => {
                                    if (value.toLowerCase().includes(search.toLowerCase())) return 1;
                                    return 0;
                                  }}>
                                    <CommandInput placeholder="Search account name or code..." className="text-xs" />
                                    <CommandEmpty className="text-xs p-4 text-center text-slate-500">No account found.</CommandEmpty>
                                    <CommandList className="max-h-[300px] overflow-y-auto">
                                      {groupedParents.map(parent => (
                                        <CommandGroup key={parent.id} heading={`${parent.accountNumber} — ${parent.name}`}>
                                          {childAccounts
                                            .filter(a => a.parentId === parent.id)
                                            .map(child => (
                                              <CommandItem
                                                key={child.id}
                                                value={`${child.accountNumber} ${child.name} ${parent.accountNumber} ${parent.name}`}
                                                onSelect={() => {
                                                  handleAccountSelect(index, child.id);
                                                  setComboboxStates(prev => ({ ...prev, [index]: false }));
                                                }}
                                                className="font-bold text-xs cursor-pointer pl-6 focus:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5"
                                              >
                                                <Check
                                                  className={cn(
                                                    "mr-2 h-4 w-4 text-[#17686F]",
                                                    child.id === field.value ? "opacity-100" : "opacity-0"
                                                  )}
                                                />
                                                <span className="font-mono text-[#17686F] mr-2">{child.accountNumber}</span>
                                                {child.name}
                                              </CommandItem>
                                            ))}
                                        </CommandGroup>
                                      ))}
                                      {ungroupedAccounts.length > 0 && (
                                        <CommandGroup heading="Ungrouped Accounts">
                                          {ungroupedAccounts.map(acc => (
                                            <CommandItem
                                              key={acc.id}
                                              value={`${acc.accountNumber} ${acc.name}`}
                                              onSelect={() => {
                                                handleAccountSelect(index, acc.id);
                                                setComboboxStates(prev => ({ ...prev, [index]: false }));
                                              }}
                                              className="font-bold text-xs cursor-pointer focus:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5"
                                            >
                                              <Check
                                                className={cn(
                                                  "mr-2 h-4 w-4 text-[#17686F]",
                                                  acc.id === field.value ? "opacity-100" : "opacity-0"
                                                )}
                                              />
                                              <span className="font-mono text-[#17686F] mr-2">{acc.accountNumber}</span>
                                              {acc.name}
                                            </CommandItem>
                                          ))}
                                        </CommandGroup>
                                      )}
                                    </CommandList>
                                  </Command>
                                </PopoverContent>
                              </Popover>
                            )}
                          />
                        </div>
                        <div className="col-span-4">
                          <FormField
                            control={form.control}
                            name={`lines.${index}.description`}
                            render={({ field }) => (
                              <Input 
                                placeholder="Line narration..." 
                                className={inputStyle} 
                                {...field} 
                                value={field.value || ""}
                              />
                            )}
                          />
                        </div>
                        <div className="col-span-2">
                          <FormField
                            control={form.control}
                            name={`lines.${index}.debit`}
                            render={({ field }) => (
                              <Input 
                                type="number" 
                                step="0.01" 
                                className={`${inputStyle} text-right tabular-nums`} 
                                {...field} 
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  field.onChange(val);
                                  if (val > 0) form.setValue(`lines.${index}.credit`, 0);
                                }}
                              />
                            )}
                          />
                        </div>
                        <div className="col-span-2">
                          <FormField
                            control={form.control}
                            name={`lines.${index}.credit`}
                            render={({ field }) => (
                              <Input 
                                type="number" 
                                step="0.01" 
                                className={`${inputStyle} text-right tabular-nums`} 
                                {...field} 
                                onChange={e => {
                                  const val = Number(e.target.value);
                                  field.onChange(val);
                                  if (val > 0) form.setValue(`lines.${index}.debit`, 0);
                                }}
                              />
                            )}
                          />
                        </div>
                        <div className="col-span-1 flex justify-end">
                          {fields.length > 2 && (
                            <Button 
                              type="button" 
                              variant="ghost" 
                              size="icon" 
                              className="text-rose-400 hover:text-rose-600 hover:bg-rose-50"
                              onClick={() => remove(index)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>

                      {/* Dynamic Sub-Fields */}
                      {(isDebtor || isCreditor || isBankOrPDC) && (
                        <div className="grid grid-cols-12 gap-4 pl-4 border-l-2 border-[#17686F]/20 ml-2 pt-2">
                            {isBankOrPDC && (
                              <>
                                <div className="col-span-3">
                                   <FormField control={form.control} name={`lines.${index}.chequeRef`} render={({field}) => (
                                     <Input placeholder="Cheque / Ref Number" className={`${inputStyle} h-9 text-[11px]`} {...field} value={field.value || ''} />
                                   )} />
                                </div>
                                <div className="col-span-3">
                                    <FormField control={form.control} name={`lines.${index}.chequeDate`} render={({field}) => (
                                      <Input type="date" placeholder="DD/MM/YYYY" className={`${inputStyle} h-9 text-[11px]`} {...field} value={field.value || ''} />
                                    )} />
                                 </div>
                                {isPDCLine && (
                                  <div className="col-span-4">
                                    <FormField control={form.control} name={`lines.${index}.bankName`} render={({field}) => (
                                      <Input
                                        placeholder="Drawer's Bank Name (e.g. HSBC, FAB)"
                                        className={`${inputStyle} h-9 text-[11px]`}
                                        {...field}
                                        value={field.value || ''}
                                      />
                                    )} />
                                  </div>
                                )}
                              </>
                            )}

                            {isDebtor && (
                              <>
                                <div className="col-span-4">
                                  <FormField control={form.control} name={`lines.${index}.contactId`} render={({field}) => {
                                    const client = clients.find(c => c.id === field.value);
                                    return (
                                      <div className="flex h-9 items-center rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 font-bold text-[11px] truncate" title={client?.name}>
                                        <span className="truncate flex-1">Client: {client ? client.name : "No matching CRM record"}</span>
                                        {client && (
                                          <CRMQuickViewSheet 
                                            crmId={client.id} 
                                            crmType="CLIENT" 
                                            triggerCode={client.clientCode || ""} 
                                          />
                                        )}
                                      </div>
                                    );
                                  }}/>
                                </div>
                                <div className="col-span-5">
                                  <FormField control={form.control} name={`lines.${index}.invoiceId`} render={({field}) => {
                                    const clientName = clients.find(c => c.id === selectedClientId)?.name;
                                    const filteredInvoices = invoices.filter(i => 
                                      (clientName && i.clientName === clientName && (Number(i.amount) - Number(i.amountPaid)) > 0.01) || i.id === field.value
                                    );
                                    const selectValue = filteredInvoices.some(i => i.id === field.value) ? field.value : "none";
                                    return (
                                      <Select onValueChange={(val) => field.onChange(val === "none" ? "" : val)} value={selectValue || "none"}>
                                        <SelectTrigger className={`${inputStyle} h-9 text-[11px]`}><SelectValue placeholder="Optional: Apply to Invoice..." /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="none">Do not apply</SelectItem>
                                          {filteredInvoices.map(i => (
                                            <SelectItem key={i.id} value={i.id}>{i.invoiceNumber} (Bal: {(Number(i.amount) - Number(i.amountPaid)).toFixed(2)})</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )
                                  }}/>
                                </div>
                              </>
                            )}

                            {isCreditor && (
                              <>
                                <div className="col-span-4">
                                  <FormField control={form.control} name={`lines.${index}.contactId`} render={({field}) => {
                                    const supplier = suppliers.find(s => s.id === field.value);
                                    return (
                                      <div className="flex h-9 items-center rounded-xl bg-amber-50 border border-amber-200 text-amber-800 px-3 font-bold text-[11px] truncate" title={supplier?.name}>
                                        <span className="truncate flex-1">Vendor: {supplier ? supplier.name : "No matching CRM record"}</span>
                                        {supplier && (
                                          <CRMQuickViewSheet 
                                            crmId={supplier.id} 
                                            crmType="SUPPLIER" 
                                            triggerCode={supplier.supplierCode || ""} 
                                          />
                                        )}
                                      </div>
                                    );
                                  }}/>
                                </div>
                                <div className="col-span-5">
                                  <FormField control={form.control} name={`lines.${index}.billId`} render={({field}) => {
                                    const vendorName = suppliers.find(s => s.id === selectedVendorId)?.name;
                                    const filteredBills = bills.filter(b => 
                                      (vendorName && b.vendorName === vendorName && (Number(b.amount) - Number(b.amountPaid)) > 0.01) || b.id === field.value
                                    );
                                    const selectValue = filteredBills.some(b => b.id === field.value) ? field.value : "none";
                                    return (
                                      <Select onValueChange={(val) => field.onChange(val === "none" ? "" : val)} value={selectValue || "none"}>
                                        <SelectTrigger className={`${inputStyle} h-9 text-[11px]`}><SelectValue placeholder="Optional: Apply to Bill..." /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="none">Do not apply</SelectItem>
                                          {filteredBills.map(b => (
                                            <SelectItem key={b.id} value={b.id}>{b.billNumber} (Bal: {(Number(b.amount) - Number(b.amountPaid)).toFixed(2)})</SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    )
                                  }}/>
                                </div>
                              </>
                            )}
                        </div>
                      )}
                    </div>
                    )
                  })}
                  
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="mt-4 w-full border-dashed border-2 border-slate-200 text-slate-500 font-bold uppercase tracking-widest text-[10px] h-10 hover:border-[#17686F]/30 hover:text-[#17686F] hover:bg-slate-50"
                    onClick={() => append({ accountId: "", description: "", debit: 0, credit: 0 })}
                  >
                    <Plus className="h-4 w-4 mr-2" /> Add Line
                  </Button>
                </div>

                <div className="bg-slate-50 border-t border-slate-100 p-6 flex justify-between items-center">
                  <div className="text-[11px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                    <Activity className="h-4 w-4" /> Status: 
                    {isBalanced ? (
                      <span className="text-emerald-500 bg-emerald-50 px-2 py-1 rounded-md">Balanced</span>
                    ) : (
                      <span className="text-rose-500 bg-rose-50 px-2 py-1 rounded-md">Out of Balance</span>
                    )}
                  </div>
                  <div className="flex gap-8 text-right">
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Debit</div>
                      <div className="font-mono text-lg font-black text-slate-700">{totalDebit.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Total Credit</div>
                      <div className="font-mono text-lg font-black text-slate-700">{totalCredit.toFixed(2)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Difference</div>
                      <div className={`font-mono text-lg font-black ${isBalanced ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {Math.abs(totalDebit - totalCredit).toFixed(2)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-4 shrink-0">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)} className="rounded-xl px-8 font-bold h-12 text-[#1D3534]">
                  CANCEL
                </Button>
                <Button 
                  type="submit" 
                  disabled={form.formState.isSubmitting}
                  className="rounded-xl bg-[#17686F] hover:bg-[#125359] text-white px-8 font-bold tracking-widest uppercase text-xs h-12 shadow-lg shadow-[#17686F]/20 flex items-center gap-2"
                >
                  {form.formState.isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {initialData?.id ? "UPDATE ENTRY" : "POST ENTRY"}
                </Button>
              </div>
            </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
