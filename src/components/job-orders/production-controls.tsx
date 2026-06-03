"use client"

import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Trash2, AlertCircle } from "lucide-react"
import { addBOQItem, deleteBOQItem, toggleBOQInStock, updateOperations, updateJobOrderStatus } from "@/app/actions/job-order"
import { toast } from "sonner"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2, Search } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { addJobOrderItem, removeJobOrderItem } from "@/app/actions/job-order"

// --- BOQ Component ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function BOQManagement({ joId, initialItems }: { joId: string, initialItems: any[] }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const [newMaterial, setNewMaterial] = React.useState({ material: "", quantity: 1, unit: "PCS" })

  async function handleAdd() {
    if (!newMaterial.material.trim()) {
      toast.error("Please enter a material name")
      return
    }

    setIsPending(true)
    try {
      const sanitizedMaterial = {
        ...newMaterial,
        quantity: isNaN(newMaterial.quantity) ? 1 : Math.max(0.1, newMaterial.quantity)
      }
      
      const result = await addBOQItem(joId, sanitizedMaterial)
      if (result.success) {
        setNewMaterial({ material: "", quantity: 1, unit: "PCS" })
        toast.success("Material added successfully")
        router.refresh()
      }
    } catch (error) {
      console.error("BOQ Add Error:", error)
      toast.error("Failed to add material to registry")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Table className="border-border">
        <TableHeader>
          <TableRow className="bg-muted/5 h-12">
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 pl-6">Material</TableHead>
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 w-[80px]">Qty</TableHead>
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 w-[80px]">Unit</TableHead>
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 w-[100px]">In Stock</TableHead>
            <TableHead className="w-[50px] pr-6"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {initialItems.map((item) => (
            <TableRow key={item.id} className={`h-14 border-b border-border/20 ${!item.inStock ? "bg-red-500/5" : ""}`}>
              <TableCell className="text-xs font-bold text-foreground opacity-90 pl-6">
                {item.material}
                {!item.inStock && (
                  <div className="flex items-center gap-2 mt-1">
                    <AlertCircle className="h-3 w-3 text-red-600/60" />
                    <Link href={`/dashboard/procurement/new?material=${item.material}&qty=${item.quantity}`} className="text-[9px] text-red-600 font-bold uppercase tracking-wider underline underline-offset-2">
                      Procurement Trigger Required
                    </Link>
                  </div>
                )}
              </TableCell>
              <TableCell className="text-xs text-muted-foreground/60">{item.quantity}</TableCell>
              <TableCell className="text-xs text-muted-foreground/60 uppercase">{item.unit}</TableCell>
              <TableCell>
                <Switch 
                  checked={item.inStock} 
                  onCheckedChange={(val) => toggleBOQInStock(item.id, val, joId)} 
                  className="scale-75"
                />
              </TableCell>
              <TableCell className="pr-6">
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-8 w-8 p-0 hover:bg-red-500/10 hover:text-red-600 disabled:opacity-30" 
                  disabled={isPending}
                  onClick={async () => {
                    setIsPending(true)
                    try {
                      await deleteBOQItem(item.id, joId)
                      router.refresh()
                    } finally {
                      setIsPending(false)
                    }
                  }}
                >
                   <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/5 h-14">
            <TableCell className="pl-6">
              <Input 
                placeholder="New material unit..." 
                className="h-8 rounded-none text-[11px] bg-background border-border/50" 
                value={newMaterial.material}
                onChange={e => setNewMaterial({...newMaterial, material: e.target.value})}
              />
            </TableCell>
            <TableCell>
              <Input 
                type="number" 
                className="h-8 rounded-none text-[11px] bg-background border-border/50" 
                value={newMaterial.quantity}
                onChange={e => setNewMaterial({...newMaterial, quantity: parseFloat(e.target.value)})}
              />
            </TableCell>
            <TableCell>
              <Input 
                className="h-8 rounded-none text-[11px] bg-background border-border/50 uppercase" 
                value={newMaterial.unit}
                onChange={e => setNewMaterial({...newMaterial, unit: e.target.value})}
              />
            </TableCell>
            <TableCell colSpan={2} className="pr-6">
              <Button 
                size="sm" 
                className="w-full h-8 rounded-xl text-[9px] font-bold uppercase tracking-widest bg-gradient-to-r from-[#17686F] to-[#008F72] text-white transition-all duration-200 ease-out hover:from-[#008F72] hover:to-[#17686F] hover:scale-[1.02] active:scale-[0.98] shadow-md shadow-[#17686F]/20 disabled:opacity-70 border-0" 
                onClick={handleAdd}
                disabled={isPending}
              >
                 {isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Plus className="h-3 w-3 mr-1" />} 
                 {isPending ? "Adding..." : "Add Entry"}
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

// --- Items to Manufacture Component ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function JobOrderItemsRegistry({ joId, initialItems, availableItems }: { joId: string, initialItems: any[], availableItems: any[] }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const [selectedItemId, setSelectedItemId] = React.useState<string>("")
  const [quantity, setQuantity] = React.useState<number>(1)
  const [searchTerm, setSearchTerm] = React.useState("")

  const filteredItems = availableItems.filter(item => 
    item.itemCode.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.description.toLowerCase().includes(searchTerm.toLowerCase())
  ).slice(0, 50) // Limit to 50 for performance

  async function handleAdd() {
    if (!selectedItemId) {
      toast.error("Please select an item")
      return
    }

    setIsPending(true)
    try {
      await addJobOrderItem(joId, { itemMasterId: selectedItemId, quantity: Math.max(0.1, quantity) })
      toast.success("Item added successfully")
      setSelectedItemId("")
      setQuantity(1)
      setSearchTerm("")
      router.refresh()
    } catch (error) {
      console.error("Add error:", error)
      toast.error("Failed to add item")
    } finally {
      setIsPending(false)
    }
  }

  async function handleRemove(itemId: string) {
    setIsPending(true)
    try {
      await removeJobOrderItem(joId, itemId)
      toast.success("Item removed")
      router.refresh()
    } catch {
      toast.error("Failed to remove item")
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-4">
      <Table className="border-border">
        <TableHeader>
          <TableRow className="bg-muted/5 h-12">
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 pl-6">Code / Description</TableHead>
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 w-[100px]">Family</TableHead>
            <TableHead className="text-[9px] uppercase font-bold tracking-wider text-muted-foreground/40 w-[80px]">Qty</TableHead>
            <TableHead className="w-[120px] text-right pr-6">Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {initialItems.map((item) => (
            <TableRow key={item.id} className="h-14 border-b border-border/20">
              <TableCell className="pl-6">
                <div className="flex flex-col">
                  <span className="font-bold text-xs text-[#17686F]">{item.itemMaster.itemCode}</span>
                  <span className="text-[10px] text-muted-foreground/60 truncate max-w-[300px]">{item.itemMaster.description}</span>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-[9px] font-bold px-2 py-1 bg-slate-100 rounded-md text-slate-500 uppercase">
                  {item.itemMaster.family}
                </span>
              </TableCell>
              <TableCell className="text-xs font-bold">{item.quantity}</TableCell>
              <TableCell className="text-right pr-6">
                <div className="flex items-center justify-end gap-2">
                  <Link href={`/dashboard/item-master/${item.itemMaster.id}`}>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="h-8 px-3 rounded-md text-[9px] font-bold uppercase tracking-widest text-[#17686F] hover:bg-[#17686F]/5 border-slate-200"
                    >
                      View Production Sheet
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="h-8 w-8 p-0 hover:bg-red-500/10 hover:text-red-600 rounded-md" 
                    disabled={isPending}
                    onClick={() => handleRemove(item.id)}
                  >
                     <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          <TableRow className="bg-muted/5 h-14">
            <TableCell colSpan={2} className="pl-6 space-y-2 py-2">
              <div className="flex flex-col gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground/50" />
                  <Input 
                    placeholder="Search by code or description..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="h-8 pl-8 text-[11px] bg-background border-border/50 w-full rounded-md" 
                  />
                </div>
                <Select value={selectedItemId} onValueChange={setSelectedItemId}>
                  <SelectTrigger className="h-8 text-[11px] bg-background border-border/50">
                    <SelectValue placeholder="Select Item to Manufacture" />
                  </SelectTrigger>
                  <SelectContent className="max-h-[200px]">
                    {filteredItems.length === 0 ? (
                       <div className="p-2 text-xs text-muted-foreground">No items found</div>
                    ) : (
                      filteredItems.map(item => (
                        <SelectItem key={item.id} value={item.id} className="text-xs font-medium">
                          {item.itemCode} - <span className="text-muted-foreground text-[10px]">{item.description.slice(0,40)}...</span>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </TableCell>
            <TableCell className="align-bottom pb-3">
              <Input 
                type="number" 
                className="h-8 rounded-md text-[11px] bg-background border-border/50" 
                value={quantity}
                onChange={e => setQuantity(parseFloat(e.target.value))}
                min={0.1}
                step={0.1}
              />
            </TableCell>
            <TableCell className="align-bottom pb-3 pr-6">
              <Button 
                size="sm" 
                className="w-full h-8 rounded-xl text-[9px] font-bold uppercase tracking-widest bg-gradient-to-r from-[#17686F] to-[#008F72] text-white transition-all duration-200 ease-out hover:from-[#008F72] hover:to-[#17686F] shadow-md shadow-[#17686F]/20 disabled:opacity-70 border-0" 
                onClick={handleAdd}
                disabled={isPending || !selectedItemId}
              >
                 {isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Plus className="h-3 w-3 mr-1" />} 
                 Add
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  )
}

// --- Operations Component ---
export function OperationsChecklist({ joId, initialOps }: { joId: string, initialOps: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const ops = JSON.parse(initialOps || "[]")

  const [newOp, setNewOp] = React.useState("")

  async function toggleOp(index: number) {
    setIsPending(true)
    try {
      const newOps = [...ops]
      newOps[index].status = newOps[index].status === "DONE" ? "PENDING" : "DONE"
      await updateOperations(joId, newOps)
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  async function removeOp(index: number) {
    setIsPending(true)
    try {
      const newOps = ops.filter((_: any, i: number) => i !== index)
      await updateOperations(joId, newOps)
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  async function addOp() {
    if (!newOp.trim()) return
    setIsPending(true)
    try {
      const newOps = [...ops, { name: newOp, status: "PENDING" }]
      await updateOperations(joId, newOps)
      setNewOp("")
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <div className="space-y-3">
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {ops.map((op: any, i: number) => (
        <div key={i} className="flex items-center gap-4 p-4 bg-muted/5 border-border/50 border group hover:border-border transition-all rounded-2xl">
          <Checkbox 
            id={`op-${i}`} 
            checked={op.status === "DONE"} 
            onCheckedChange={() => toggleOp(i)}
            disabled={isPending}
            className="rounded-none h-4 w-4 border-border disabled:opacity-50"
          />
          <div className="flex flex-col flex-1">
            <label htmlFor={`op-${i}`} className={`text-[11px] font-bold uppercase tracking-tight ${op.status === "DONE" ? 'line-through text-muted-foreground/30' : 'text-foreground/80'}`}>
              {op.name}
            </label>
            <span className={`text-[8px] font-bold uppercase tracking-[0.15em] ${op.status === "DONE" ? 'text-emerald-600/40' : 'text-[#17686F]/60'}`}>{op.status}</span>
          </div>
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-6 w-6 p-0 hover:bg-red-500/10 hover:text-red-600 text-muted-foreground/40" 
            disabled={isPending}
            onClick={() => removeOp(i)}
          >
             <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      ))}
      {ops.length === 0 && (
        <p className="text-[10px] text-muted-foreground/40 uppercase font-bold tracking-widest pt-4">Zero operations detected in registry.</p>
      )}
      
      <div className="flex items-center gap-2 mt-4 pt-4 border-t border-border/50">
        <Input 
          placeholder="New operation..."
          value={newOp}
          onChange={(e) => setNewOp(e.target.value)}
          className="h-8 text-[11px] bg-muted/5 border-border/50"
          onKeyDown={(e) => e.key === 'Enter' && addOp()}
        />
        <Button 
          size="sm" 
          className="h-8 px-4 text-[9px] font-bold uppercase tracking-widest bg-gradient-to-r from-[#17686F] to-[#008F72] text-white hover:from-[#008F72] hover:to-[#17686F] disabled:opacity-70 border-0 rounded-md"
          onClick={addOp}
          disabled={isPending || !newOp.trim()}
        >
          {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
        </Button>
      </div>
    </div>
  )
}

// --- Status Actions ---
export function ProductionStatusActions({ joId, currentStatus }: { joId: string, currentStatus: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const nextStatusMap: Record<string, string> = {
    "OPEN": "IN_PROGRESS",
    "IN_PROGRESS": "QC_REVIEW",
    "QC_REVIEW": "COMPLETED"
  }

  const next = nextStatusMap[currentStatus]
  const isFinal = currentStatus === "COMPLETED"

  return (
    <div className="space-y-4">
      <label className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-[0.15em]">Registry Lifecycle</label>
      {!isFinal && next && (
        <Button 
          className="w-full rounded-[1.5rem] h-12 uppercase font-bold text-[10px] tracking-widest bg-gradient-to-r from-[#17686F] to-[#008F72] text-white border-0 transition-all duration-200 ease-out hover:from-[#008F72] hover:to-[#17686F] hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/40 disabled:opacity-70" 
          disabled={isPending}
          onClick={async () => {
            setIsPending(true)
            try {
              await updateJobOrderStatus(joId, next)
              toast.success(`Order promoted to ${next.replace('_', ' ')}`)
              router.refresh()
            } catch {
              toast.error("Promotion failed")
            } finally {
              setIsPending(false)
            }
          }}
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
          {isPending ? "Processing..." : `Promote to ${next.replace('_', ' ')}`}
        </Button>
      )}
      {isFinal && (
        <div className="p-4 bg-emerald-500/5 border-emerald-500/20 border text-emerald-700/60 font-bold text-center text-[10px] uppercase tracking-widest">
           System Registry: COMPLETED
        </div>
      )}
    </div>
  )
}
