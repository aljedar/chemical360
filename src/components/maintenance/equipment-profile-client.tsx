"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import {
  ArrowLeft,
  Tag,
  FileDown,
  Trash2,
  ExternalLink,
  ClipboardCheck,
  AlertTriangle,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { disposeEquipment } from "@/app/actions/maintenance"
import { MaintenanceRecordModal } from "./maintenance-record-modal"

const STATUS_STYLES: Record<string, string> = {
  OPERATIONAL: "bg-emerald-50 text-emerald-700 border-emerald-200",
  UNDER_MAINTENANCE: "bg-amber-50 text-amber-700 border-amber-200",
  OUT_OF_SERVICE: "bg-rose-50 text-rose-700 border-rose-200",
  DISPOSED: "bg-slate-100 text-slate-600 border-slate-300",
}

const STATUS_LABELS: Record<string, string> = {
  OPERATIONAL: "Operational",
  UNDER_MAINTENANCE: "Under Maintenance",
  OUT_OF_SERVICE: "Out of Service",
  DISPOSED: "Disposed",
}

export function EquipmentProfileClient({
  equipment,
  jobOrders,
}: {
  equipment: any
  jobOrders: Array<{ id: string; jobOrderNumber: string | null }>
}) {
  const router = useRouter()
  const [disposeOpen, setDisposeOpen] = useState(false)
  const [disposeReason, setDisposeReason] = useState("")
  const [disposing, setDisposing] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null)
  const [recordModalOpen, setRecordModalOpen] = useState(false)

  const isDisposed = equipment.status === "DISPOSED"

  async function handleDispose() {
    if (!disposeReason.trim()) {
      toast.error("Please enter a disposal note/reason.")
      return
    }
    setDisposing(true)
    try {
      const res = await disposeEquipment(equipment.id, disposeReason)
      if (!res.success) {
        toast.error(res.error || "Failed to dispose equipment")
        return
      }
      toast.success(`${equipment.equipmentId} marked as Disposed (read-only)`)
      setDisposeOpen(false)
      router.refresh()
    } finally {
      setDisposing(false)
    }
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/maintenance">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-1.5" />
              Back
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-bold font-mono text-[#1F4E54]">
                {equipment.equipmentId}
              </h1>
              <Badge
                variant="outline"
                className={STATUS_STYLES[equipment.status] || "bg-slate-100"}
              >
                {STATUS_LABELS[equipment.status] || equipment.status}
              </Badge>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {equipment.itemMaster?.description || `${equipment.brand} ${equipment.modelName}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            onClick={() => window.open(`/api/maintenance/equipment/${equipment.id}/label`, "_blank")}
          >
            <Tag className="h-4 w-4 mr-1.5" />
            Print Asset Label
          </Button>
          {!isDisposed && (
            <Button
              variant="destructive"
              onClick={() => setDisposeOpen(true)}
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              Dispose Equipment
            </Button>
          )}
        </div>
      </div>

      {isDisposed && (
        <div className="rounded-xl border border-slate-300 bg-slate-100 p-4 flex items-start gap-3">
          <AlertTriangle className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-700">
            <div className="font-bold">Equipment Disposed (Permanently Locked)</div>
            <div className="mt-1">
              <strong>Note:</strong> {equipment.disposalReason}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Disposed by {equipment.disposedBy || "User"}{" "}
              {equipment.disposedAt
                ? `on ${format(new Date(equipment.disposedAt), "dd/MM/yyyy HH:mm")}`
                : ""}
            </div>
          </div>
        </div>
      )}

      {/* Equipment Specifications & Schedule Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1F4E54]">
            Equipment Details
          </h2>
          <div className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
            <div>
              <div className="text-xs text-slate-400">Item Master Code</div>
              <div className="font-mono font-semibold">{equipment.itemMaster?.itemCode}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Category / Type</div>
              <div className="font-medium">{equipment.equipmentType}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Brand</div>
              <div className="font-medium">{equipment.brand}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Model Name</div>
              <div className="font-medium">{equipment.modelName}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Location</div>
              <div className="font-medium">{equipment.location}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Responsible Person</div>
              <div className="font-medium">
                {equipment.responsible?.name} {equipment.responsible?.lastName || ""}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">LPO Reference</div>
              <div className="font-medium">{equipment.purchaseOrder?.poNumber || "None"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">MIN Reference</div>
              <div className="font-medium">{equipment.minReference || "None"}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Registration Date</div>
              <div className="font-medium">
                {format(new Date(equipment.registrationDate), "dd/MM/yyyy")}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Technical Data Sheet</div>
              {equipment.itemMaster?.pdfUrl ? (
                <a
                  href={equipment.itemMaster.pdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#1F4E54] font-medium underline"
                >
                  Open PDF <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <div className="text-slate-400">None</div>
              )}
            </div>
            {equipment.additionalNotes && (
              <div className="col-span-2 pt-1">
                <div className="text-xs text-slate-400">Additional Information / Standards</div>
                <div className="text-slate-700">{equipment.additionalNotes}</div>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#1F4E54]">
            Inspection & Calibration Schedules
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="rounded-lg border bg-slate-50 p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500">INSPECTION SCHEDULE</div>
              <div className="text-sm font-bold text-slate-800">{equipment.inspectionFrequency}</div>
              <div className="text-xs text-slate-500 pt-1">Next Inspection Due:</div>
              <div className="text-base font-bold text-[#1F4E54]">
                {equipment.nextInspectionDate && !isDisposed
                  ? format(new Date(equipment.nextInspectionDate), "dd/MM/yyyy")
                  : "N/A"}
              </div>
            </div>

            <div className="rounded-lg border bg-slate-50 p-4 space-y-1">
              <div className="text-xs font-semibold text-slate-500">CALIBRATION SCHEDULE</div>
              <div className="text-sm font-bold text-slate-800">{equipment.calibrationFrequency}</div>
              <div className="text-xs text-slate-500 pt-1">Next Calibration Due:</div>
              <div className="text-base font-bold text-[#1F4E54]">
                {equipment.nextCalibrationDate && !isDisposed
                  ? format(new Date(equipment.nextCalibrationDate), "dd/MM/yyyy")
                  : "N/A"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Equipment History Table */}
      <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
        <div className="border-b px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-800">
            Maintenance & Calibration History ({equipment.records.length})
          </h2>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Record N°</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Result</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {equipment.records.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  No maintenance or calibration records logged for this equipment yet.
                </td>
              </tr>
            ) : (
              equipment.records.map((rec: any) => {
                const d = rec.actualDate || rec.createdAt
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">{rec.recordNumber}</td>
                    <td className="px-4 py-3 text-xs">{rec.recordCategory}</td>
                    <td className="px-4 py-3 text-xs">{rec.type}</td>
                    <td className="px-4 py-3 text-xs">{rec.source}</td>
                    <td className="px-4 py-3 text-xs">{format(new Date(d), "dd/MM/yyyy")}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={
                          rec.status === "DRAFT"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }
                      >
                        {rec.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {rec.result === "SATISFACTORY" ? (
                        <span className="text-emerald-600">Satisfactory</span>
                      ) : rec.result === "UNSATISFACTORY" ? (
                        <span className="text-rose-600">Unsatisfactory</span>
                      ) : (
                        <span className="text-slate-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 px-2.5 text-xs"
                          onClick={() => {
                            setSelectedRecord(rec)
                            setRecordModalOpen(true)
                          }}
                        >
                          <ClipboardCheck className="h-3.5 w-3.5 mr-1" />
                          {rec.status === "DRAFT" && !isDisposed ? "Fill / Approve" : "View"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => window.open(`/api/maintenance/${rec.id}/pdf`, "_blank")}
                        >
                          <FileDown className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Dispose Equipment Dialog */}
      <Dialog open={disposeOpen} onOpenChange={setDisposeOpen}>
        <DialogContent className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="text-rose-700">
              Dispose Equipment — {equipment.equipmentId}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <p className="text-xs text-slate-600">
              Once marked as <strong>Disposed</strong>, this equipment becomes permanently read-only
              and cannot be edited or included in new maintenance records.
            </p>
            <div className="space-y-1.5">
              <Label>Disposal Note / Reason *</Label>
              <Textarea
                rows={3}
                placeholder="Explain why this equipment was lost, scrapped, or cannot be repaired..."
                value={disposeReason}
                onChange={(e) => setDisposeReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisposeOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDispose} disabled={disposing}>
              Confirm Dispose
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MaintenanceRecordModal
        open={recordModalOpen}
        onOpenChange={setRecordModalOpen}
        record={selectedRecord}
        jobOrders={jobOrders}
        onSaved={() => router.refresh()}
      />
    </div>
  )
}
