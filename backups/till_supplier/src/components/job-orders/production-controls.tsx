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
import { Loader2 } from "lucide-react"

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

// --- Operations Component ---
export function OperationsChecklist({ joId, initialOps }: { joId: string, initialOps: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const ops = JSON.parse(initialOps || "[]")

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
          <div className="flex flex-col">
            <label htmlFor={`op-${i}`} className={`text-[11px] font-bold uppercase tracking-tight ${op.status === "DONE" ? 'line-through text-muted-foreground/30' : 'text-foreground/80'}`}>
              {op.name}
            </label>
            <span className={`text-[8px] font-bold uppercase tracking-[0.15em] ${op.status === "DONE" ? 'text-emerald-600/40' : 'text-[#17686F]/60'}`}>{op.status}</span>
          </div>
        </div>
      ))}
      {ops.length === 0 && (
        <p className="text-[10px] text-muted-foreground/40 uppercase font-bold tracking-widest pt-4">Zero operations detected in registry.</p>
      )}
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
