"use client"

import { useState, useEffect } from "react"
import { format } from "date-fns"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { toast } from "sonner"
import { FileDown, CheckCircle2, Save } from "lucide-react"
import { approveMaintenanceRecord, saveMaintenanceDraft } from "@/app/actions/maintenance"

interface MaintenanceRecordModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  record: any | null
  jobOrders: Array<{ id: string; jobOrderNumber: string | null }>
  onSaved: () => void
}

export function MaintenanceRecordModal({
  open,
  onOpenChange,
  record,
  jobOrders,
  onSaved,
}: MaintenanceRecordModalProps) {
  const [reportText, setReportText] = useState("")
  const [result, setResult] = useState<"SATISFACTORY" | "UNSATISFACTORY" | "">("")
  const [actualDate, setActualDate] = useState("")
  const [jobOrderId, setJobOrderId] = useState<string>("NONE")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (record) {
      setReportText(record.reportText || "")
      setResult((record.result as any) || "")
      const d = record.actualDate ? new Date(record.actualDate) : new Date(record.createdAt)
      setActualDate(format(d, "yyyy-MM-dd"))
      setJobOrderId(record.jobOrderId || "NONE")
    }
  }, [record])

  if (!record) return null

  const isDraft = record.status === "DRAFT"
  const isCalibration = record.recordCategory === "CALIBRATION"
  const primaryEq = record.equipments?.[0]?.equipment

  async function handleSaveDraft() {
    setSaving(true)
    try {
      const res = await saveMaintenanceDraft({
        recordId: record.id,
        reportText,
        result: result || null,
        actualDate,
        jobOrderId: jobOrderId === "NONE" ? null : jobOrderId,
      })
      if (!res.success) {
        toast.error(res.error || "Failed to save draft")
        return
      }
      toast.success("Draft saved")
      onSaved()
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  async function handleApprove() {
    if (!result) {
      toast.error("Please select Satisfactory or Unsatisfactory before approving.")
      return
    }
    setSaving(true)
    try {
      const res = await approveMaintenanceRecord({
        recordId: record.id,
        reportText,
        result,
        actualDate,
        jobOrderId: jobOrderId === "NONE" ? null : jobOrderId,
      })
      if (!res.success) {
        toast.error(res.error || "Failed to approve record")
        return
      }
      toast.success("Record approved and equipment status updated")
      onSaved()
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3 pr-6">
            <div>
              <DialogTitle className="text-lg font-bold text-[#1F4E54]">
                {isCalibration ? "Calibration Record" : "Maintenance Record"} — {record.recordNumber}
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-1">
                {record.type} • {record.source} •{" "}
                {record.equipments?.map((e: any) => e.equipment?.equipmentId).join(", ")}
              </p>
            </div>
            <Badge
              className={
                isDraft
                  ? "bg-amber-100 text-amber-800 border-amber-200"
                  : "bg-emerald-100 text-emerald-800 border-emerald-200"
              }
            >
              {record.status}
            </Badge>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          {primaryEq && (
            <div className="rounded-lg border bg-slate-50 p-3 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="font-semibold text-slate-500">Description: </span>
                <span className="text-slate-800">
                  {primaryEq.itemMaster?.description || primaryEq.modelName}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Brand / Model: </span>
                <span className="text-slate-800">
                  {primaryEq.brand} {primaryEq.modelName}
                </span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Location: </span>
                <span className="text-slate-800">{primaryEq.location}</span>
              </div>
              <div>
                <span className="font-semibold text-slate-500">Item Code: </span>
                <span className="text-slate-800">{primaryEq.itemMaster?.itemCode}</span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Actual Completion Date</Label>
              <Input
                type="date"
                value={actualDate}
                onChange={(e) => setActualDate(e.target.value)}
                disabled={!isDraft}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Linked Internal Job Order (Optional)</Label>
              <Select value={jobOrderId} onValueChange={setJobOrderId} disabled={!isDraft}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">None</SelectItem>
                  {jobOrders.map((jo) => (
                    <SelectItem key={jo.id} value={jo.id}>
                      {jo.jobOrderNumber || jo.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>{isCalibration ? "Calibration Report" : "Maintenance Report"}</Label>
            <Textarea
              rows={6}
              placeholder="Enter inspection findings, parts replaced, calibration measurements, or remarks..."
              value={reportText}
              onChange={(e) => setReportText(e.target.value)}
              disabled={!isDraft}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Result *</Label>
            <Select
              value={result}
              onValueChange={(v) => setResult(v as "SATISFACTORY" | "UNSATISFACTORY")}
              disabled={!isDraft}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select result..." />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="SATISFACTORY">Satisfactory (Equipment → Operational)</SelectItem>
                <SelectItem value="UNSATISFACTORY">Unsatisfactory (Equipment → Out of Service)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {!isDraft && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              Digitally Approved by <strong>{record.approvedBy || "User"}</strong>
              {record.approvedAt
                ? ` on ${format(new Date(record.approvedAt), "dd/MM/yyyy HH:mm")}`
                : ""}
            </div>
          )}
        </div>

        <DialogFooter className="flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.open(`/api/maintenance/${record.id}/pdf`, "_blank")}
          >
            <FileDown className="h-4 w-4 mr-1.5" />
            Download PDF
          </Button>

          {isDraft && (
            <>
              <Button type="button" variant="secondary" onClick={handleSaveDraft} disabled={saving}>
                <Save className="h-4 w-4 mr-1.5" />
                Save Draft
              </Button>
              <Button
                type="button"
                className="bg-[#1F4E54] hover:bg-[#173d42] text-white"
                onClick={handleApprove}
                disabled={saving}
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                Approve
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
