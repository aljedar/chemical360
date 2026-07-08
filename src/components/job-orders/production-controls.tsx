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

// Inline dropdown for suggestions
function SuggestionDropdown({
  items,
  onSelect,
  visible,
}: {
  items: { primary: string; secondary: string; accent?: string }[]
  onSelect: (i: number) => void
  visible: boolean
}) {
  if (!visible || items.length === 0) return null

  return (
    <div
      style={{
        position: "absolute",
        top: "calc(100% + 4px)",
        left: 0,
        minWidth: "260px",
        zIndex: 9999,
        background: "#fff",
        border: "1px solid #e2e8f0",
        borderRadius: "12px",
        boxShadow: "0 20px 40px rgba(0,0,0,0.12)",
        overflow: "hidden",
      }}
    >
      {items.map((item, i) => (
        <div
          key={i}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onSelect(i)}
          style={{
            padding: "10px 16px",
            cursor: "pointer",
            borderBottom: i < items.length - 1 ? "1px solid #f8fafc" : "none",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.background = "rgba(23,104,111,0.08)" }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.background = "#fff" }}
        >
          <span style={{ fontSize: "11px", fontWeight: 900, color: "#1D3534", fontFamily: "monospace" }}>
            {item.primary}
            {item.accent && <span style={{ color: "#17686F", marginLeft: "8px" }}>{item.accent}</span>}
          </span>
          <span style={{ fontSize: "9px", fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: "0.1em" }}>
            {item.secondary}
          </span>
        </div>
      ))}
    </div>
  )
}

// --- Items to Manufacture Component ---
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function JobOrderItemsRegistry({ joId, initialItems, availableItems, status }: { joId: string, initialItems: any[], availableItems: any[], status?: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const isLocked = status && status !== "OPEN"
  
  const [selectedItemCode, setSelectedItemCode] = React.useState("")
  const [description, setDescription] = React.useState("")
  const [unit, setUnit] = React.useState("PCS")
  const [quantity, setQuantity] = React.useState<number>(1)
  
  const [activeSuggestion, setActiveSuggestion] = React.useState(false)

  const searchVal = selectedItemCode.toLowerCase()
  const filteredItems = selectedItemCode ? availableItems.filter(m => 
    (m.description || "").toLowerCase().includes(searchVal) || 
    m.itemCode.toLowerCase().includes(searchVal)
  ).slice(0, 5) : []

  function fillFromMaster(item: any) {
    setSelectedItemCode(item.itemCode)
    setDescription(item.description || "")
    setUnit(item.unit || "PCS")

    setActiveSuggestion(false)
  }

  async function handleAdd() {
    if (!selectedItemCode.trim()) {
       toast.error("Please enter an Item Code.")
       return
    }

    setIsPending(true)
    try {
      await addJobOrderItem(joId, { 
        itemCode: selectedItemCode, 
        description: description,
        unit: unit,
        quantity: Math.max(0.1, quantity) 
      })
      toast.success("Item added successfully")
      setSelectedItemCode("")
      setDescription("")
      setUnit("PCS")
      setQuantity(1)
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

  const inputStyle = "w-full bg-white border border-slate-100 rounded-xl px-4 py-2 text-[11px] font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#17686F]/20 focus:border-[#17686F]/30 transition-all placeholder:text-slate-300 placeholder:font-bold"

  return (
    <div className="space-y-4 overflow-visible p-2">
      <div className="overflow-visible w-full">
        <table className="w-full text-left" style={{ borderCollapse: "collapse" }}>
          <thead>
            <tr className="bg-slate-50/50" style={{ borderBottom: "1px solid #f1f5f9" }}>
              <th className="text-[10px] uppercase font-black tracking-widest text-slate-400 py-4 px-6 w-[25%]">ITEM N°</th>
              <th className="text-[10px] uppercase font-black tracking-widest text-slate-400 py-4 px-4">ITEM DESCRIPTION</th>
              <th className="text-[10px] uppercase font-black tracking-widest text-slate-400 py-4 px-4 text-center w-[15%]">UNIT</th>
              <th className="text-[10px] uppercase font-black tracking-widest text-slate-400 py-4 px-4 text-center w-[15%]">QUANTITY</th>
              <th className="w-[50px] pr-6"></th>
            </tr>
          </thead>
          <tbody>
            {initialItems.map((item) => (
              <tr key={item.id} style={{ borderBottom: "1px solid #f8fafc", height: "56px" }}>
                <td className="px-6 py-2">
                  <span className="font-bold text-xs text-[#17686F] block">
                    {item.itemMaster?.itemCode ?? item.itemCode ?? "—"}
                  </span>
                </td>
                <td className="px-4 py-2">
                  <span className="text-[11px] font-medium text-slate-600 block">
                    {item.itemMaster?.description ?? item.description ?? "-"}
                  </span>
                </td>
                <td className="px-4 py-2 text-center">
                  <span className="text-[11px] font-bold text-slate-500 uppercase">
                    {item.itemMaster?.unit ?? item.unit ?? "PCS"}
                  </span>
                </td>
                <td className="px-4 py-2 text-center">
                  <span className="text-[12px] font-black text-slate-800">{item.quantity}</span>
                </td>
                <td className="px-4 py-2 text-right pr-6">
                  {!isLocked && (
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-red-500/10 hover:text-red-600 rounded-md" disabled={isPending} onClick={() => handleRemove(item.id)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </td>
              </tr>
            ))}
            {!isLocked && (
              <tr style={{ height: "64px", overflow: "visible" }}>
              <td style={{ paddingLeft: "24px", paddingRight: "8px", overflow: "visible", position: "relative" }}>
                <div style={{ position: "relative" }}>
                  <input 
                    type="text"
                    className={inputStyle} 
                    placeholder="CODE..." 
                    autoComplete="off"
                    value={selectedItemCode}
                    onChange={(e) => { setSelectedItemCode(e.target.value); setActiveSuggestion(e.target.value.length > 0) }}
                    onBlur={() => setTimeout(() => setActiveSuggestion(false), 200)}
                  />
                  <SuggestionDropdown
                    visible={activeSuggestion}
                    items={filteredItems.map(m => ({ primary: m.itemCode, secondary: `${m.description || m.itemCode} // UNIT: ${m.unit || "PCS"}` }))}
                    onSelect={(i) => fillFromMaster(filteredItems[i])}
                  />
                </div>
              </td>
              <td style={{ padding: "0 8px" }}>
                <input type="text" className={inputStyle} placeholder="DESCRIPTION..." value={description} onChange={e => setDescription(e.target.value)} />
              </td>
              <td style={{ padding: "0 8px", textAlign: "center" }}>
                <input type="text" className={`${inputStyle} text-center`} placeholder="PCS" value={unit} onChange={e => setUnit(e.target.value)} />
              </td>
              <td style={{ padding: "0 8px", textAlign: "center" }}>
                <input type="number" className={`${inputStyle} text-center`} min={0.1} step={0.1} value={quantity} onChange={e => setQuantity(e.target.value === "" ? 1 : Number(e.target.value))} />
              </td>
              <td style={{ paddingRight: "24px", textAlign: "center" }}>
                <Button size="sm" onClick={handleAdd} disabled={isPending || !selectedItemCode} className="h-9 w-full rounded-xl text-[9px] font-bold uppercase tracking-widest bg-[#17686F] text-white hover:bg-[#125358] shadow-sm">
                  {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
                </Button>
              </td>
            </tr>
            )}
          </tbody>
        </table>
      </div>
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

  const STANDARD_CHECKPOINTS = [
    "Material Preparation",
    "Primary Fabrication",
    "Finishing & Assembly",
    "Surface Treatment",
    "Sub-Contracting",
    "Quality Assurance Review",
    "Packaging & Dispatch Ready"
  ]

  async function addOp(opName?: string) {
    const nameToAdd = opName || newOp
    if (!nameToAdd.trim()) return
    setIsPending(true)
    try {
      const newOps = [...ops, { name: nameToAdd, status: "PENDING" }]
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
          onClick={() => addOp()}
          disabled={isPending || !newOp.trim()}
        >
          {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <Plus className="h-3 w-3" />}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 pt-2">
        {STANDARD_CHECKPOINTS.map((checkpoint, idx) => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const isAdded = ops.some((o: any) => o.name === checkpoint)
          if (isAdded) return null
          return (
            <Button
              key={idx}
              variant="outline"
              size="sm"
              className="h-6 text-[9px] font-bold uppercase tracking-widest text-slate-500 hover:text-[#17686F] hover:bg-[#17686F]/5 border-slate-200 rounded-full px-3 py-0"
              onClick={() => addOp(checkpoint)}
              disabled={isPending}
            >
              + {checkpoint}
            </Button>
          )
        })}
      </div>
    </div>
  )
}

// --- Status Actions ---
export function ProductionStatusActions({ joId, currentStatus, initialOps = "[]" }: { joId: string, currentStatus: string, initialOps?: string }) {
  const router = useRouter()
  const [isPending, setIsPending] = React.useState(false)
  const nextStatusMap: Record<string, string> = {
    "OPEN": "IN_PROGRESS",
    "IN_PROGRESS": "QC_REVIEW",
    "QC_REVIEW": "COMPLETED"
  }

  const next = nextStatusMap[currentStatus]
  const isFinal = currentStatus === "COMPLETED"

  let ops: any[] = []
  try {
    ops = JSON.parse(initialOps)
  } catch (e) {
    console.error(e)
  }

  // Check if Job Order can be promoted
  // For IN_PROGRESS -> QC_REVIEW, we require at least 1 checkpoint and 100% completion
  // Same for QC_REVIEW -> COMPLETED if needed, but let's just make it a general rule for advancing past IN_PROGRESS
  const totalOps = ops.length
  const completedOps = ops.filter(o => o.status === "DONE").length
  const isProgress100 = totalOps > 0 && completedOps === totalOps
  
  // Only block promotion if we are actually progressing through checkpoints (e.g. IN_PROGRESS or QC_REVIEW)
  // If OPEN -> IN_PROGRESS, it's fine. If IN_PROGRESS -> QC_REVIEW or QC_REVIEW -> COMPLETED, we need 100%.
  const requiresCompletion = currentStatus === "IN_PROGRESS" || currentStatus === "QC_REVIEW"
  const cannotPromote = requiresCompletion && !isProgress100

  return (
    <div className="space-y-4">
      <label className="text-[9px] font-bold text-muted-foreground/40 uppercase tracking-[0.15em]">Registry Lifecycle</label>
      {!isFinal && next && (
        <div className="space-y-3">
          {/* Progress indicator — only show when checkpoints are required */}
          {requiresCompletion && totalOps > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-bold uppercase tracking-widest text-muted-foreground/50">
                  Checkpoint Progress
                </span>
                <span className={`text-[9px] font-black uppercase tracking-widest ${isProgress100 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {completedOps} / {totalOps} Done
                </span>
              </div>
              <div className="w-full h-1.5 bg-muted/20 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${isProgress100 ? 'bg-emerald-500' : 'bg-amber-400'}`}
                  style={{ width: `${totalOps > 0 ? (completedOps / totalOps) * 100 : 0}%` }}
                />
              </div>
            </div>
          )}
          {requiresCompletion && totalOps === 0 && (
            <p className="text-center text-[10px] text-amber-600/70 font-bold tracking-wide">
              Add at least one checkpoint to proceed.
            </p>
          )}
          <Button 
            className="w-full rounded-[1.5rem] h-12 uppercase font-bold text-[10px] tracking-widest bg-gradient-to-r from-[#17686F] to-[#008F72] text-white border-0 transition-all duration-200 ease-out hover:from-[#008F72] hover:to-[#17686F] hover:scale-[1.02] active:scale-[0.98] shadow-xl shadow-[#17686F]/30 hover:shadow-2xl hover:shadow-[#17686F]/40 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100" 
            disabled={isPending || cannotPromote}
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
          {cannotPromote && totalOps > 0 && (
             <p className="text-center text-[10px] text-amber-600 font-bold tracking-wide">
               Complete all {totalOps} checkpoints to promote this order.
             </p>
          )}
        </div>
      )}
      {isFinal && (
        <div className="p-4 bg-emerald-500/5 border-emerald-500/20 border text-emerald-700/60 font-bold text-center text-[10px] uppercase tracking-widest">
           System Registry: COMPLETED
        </div>
      )}
    </div>
  )
}
