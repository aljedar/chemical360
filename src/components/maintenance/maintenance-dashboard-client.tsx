"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { format } from "date-fns"
import {
  Wrench,
  Plus,
  Search,
  FileDown,
  Tag,
  ExternalLink,
  ClipboardCheck,
  Check,
  ShieldCheck,
  Activity,
  AlertTriangle,
  Clock,
  Layers,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  registerEquipment,
  createMaintenanceRecord,
  ScheduleFrequency,
  CustomUnit,
} from "@/app/actions/maintenance"
import { MaintenanceRecordModal } from "./maintenance-record-modal"

interface MaintenanceDashboardClientProps {
  initialData: {
    kpis: {
      totalRegistered: number
      operational: number
      underMaintenance: number
      outOfService: number
      disposed: number
      dueSoon: number
      overdue: number
    }
    equipments: any[]
    maintenanceRecords: any[]
    calibrationRecords: any[]
    itemMasters: any[]
    employees: any[]
    purchaseOrders: any[]
    jobOrders: any[]
  }
}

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

const FREQUENCIES: Array<{ value: ScheduleFrequency; label: string }> = [
  { value: "WEEKLY", label: "Weekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "QUARTERLY", label: "Quarterly" },
  { value: "SEMESTERLY", label: "Semesterly" },
  { value: "ANNUALLY", label: "Annually" },
  { value: "CUSTOM", label: "Custom" },
  { value: "NA", label: "N/A" },
]

function ScheduleCell({ date, health }: { date: Date | string | null; health: string }) {
  if (!date || health === "NA") {
    return <span className="text-slate-400 text-xs">N/A</span>
  }
  const formatted = format(new Date(date), "dd/MM/yyyy")
  const subLabel =
    health === "OVERDUE"
      ? "Overdue"
      : health === "DUE_SOON"
      ? "Due soon"
      : "On schedule"
  const color =
    health === "OVERDUE"
      ? "text-rose-600"
      : health === "DUE_SOON"
      ? "text-amber-600"
      : "text-emerald-600"

  return (
    <div className="leading-tight">
      <div className={`text-xs font-semibold ${color}`}>{formatted}</div>
      <div className={`text-[11px] ${color}`}>{subLabel}</div>
    </div>
  )
}

export function MaintenanceDashboardClient({ initialData }: MaintenanceDashboardClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState("register")
  const [search, setSearch] = useState("")
  const [typeFilter, setTypeFilter] = useState("ALL")
  const [statusFilter, setStatusFilter] = useState("ALL")

  // Modals
  const [registerOpen, setRegisterOpen] = useState(false)
  const [createRecordOpen, setCreateRecordOpen] = useState(false)
  const [selectedRecord, setSelectedRecord] = useState<any | null>(null)
  const [recordModalOpen, setRecordModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // Register Equipment state
  const [regItemId, setRegItemId] = useState("")
  const [regBrand, setRegBrand] = useState("")
  const [regModel, setRegModel] = useState("")
  const [regType, setRegType] = useState("Machinery")
  const [regLocation, setRegLocation] = useState("SHED 1")
  const [regResponsibleId, setRegResponsibleId] = useState("")
  const [regPoId, setRegPoId] = useState("NONE")
  const [regDate, setRegDate] = useState(format(new Date(), "yyyy-MM-dd"))
  const [regInspFreq, setRegInspFreq] = useState<ScheduleFrequency>("ANNUALLY")
  const [regInspCustomVal, setRegInspCustomVal] = useState("30")
  const [regInspCustomUnit, setRegInspCustomUnit] = useState<CustomUnit>("DAYS")
  const [regCalFreq, setRegCalFreq] = useState<ScheduleFrequency>("NA")
  const [regCalCustomVal, setRegCalCustomVal] = useState("30")
  const [regCalCustomUnit, setRegCalCustomUnit] = useState<CustomUnit>("DAYS")
  const [regNotes, setRegNotes] = useState("")

  // Create Maintenance / Calibration Record state
  const [recCategory, setRecCategory] = useState<"MAINTENANCE" | "CALIBRATION">("MAINTENANCE")
  const [recType, setRecType] = useState<"PREVENTIVE" | "CORRECTIVE">("PREVENTIVE")
  const [recSource, setRecSource] = useState<"INTERNAL" | "EXTERNAL">("INTERNAL")
  const [recJobOrderId, setRecJobOrderId] = useState("NONE")
  const [recSelectedEqIds, setRecSelectedEqIds] = useState<string[]>([])

  const selectedItemMaster = useMemo(
    () => initialData.itemMasters.find((i) => i.id === regItemId) || null,
    [initialData.itemMasters, regItemId]
  )

  const suggestedPos = useMemo(() => {
    if (!regItemId) return initialData.purchaseOrders
    const matching = initialData.purchaseOrders.filter((po) =>
      po.items?.some((it: any) => it.itemMasterId === regItemId)
    )
    return matching.length > 0 ? matching : initialData.purchaseOrders
  }, [initialData.purchaseOrders, regItemId])

  const equipmentTypes = useMemo(() => {
    const set = new Set<string>()
    initialData.equipments.forEach((eq) => {
      if (eq.equipmentType) set.add(eq.equipmentType)
    })
    return Array.from(set).sort()
  }, [initialData.equipments])

  const filteredEquipments = useMemo(() => {
    return initialData.equipments.filter((eq) => {
      if (typeFilter !== "ALL" && eq.equipmentType !== typeFilter) return false
      if (statusFilter !== "ALL" && eq.status !== statusFilter) return false
      if (search.trim()) {
        const q = search.toLowerCase()
        const hay = [
          eq.equipmentId,
          eq.itemMaster?.itemCode,
          eq.itemMaster?.description,
          eq.brand,
          eq.modelName,
          eq.location,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [initialData.equipments, typeFilter, statusFilter, search])

  // Eligible non-disposed equipments for Create Record (enforce same ItemMaster code for grouping)
  const activeEquipments = useMemo(
    () => initialData.equipments.filter((eq) => eq.status !== "DISPOSED"),
    [initialData.equipments]
  )

  const lockedItemMasterId = useMemo(() => {
    if (recSelectedEqIds.length === 0) return null
    const first = activeEquipments.find((eq) => eq.id === recSelectedEqIds[0])
    return first?.itemMasterId || null
  }, [recSelectedEqIds, activeEquipments])

  function handleSelectItemMaster(itemId: string) {
    setRegItemId(itemId)
    const item = initialData.itemMasters.find((i) => i.id === itemId)
    if (item?.category) setRegType(item.category)
    const matchedPo = initialData.purchaseOrders.find((po) =>
      po.items?.some((it: any) => it.itemMasterId === itemId)
    )
    setRegPoId(matchedPo ? matchedPo.id : "NONE")
  }

  function toggleEquipmentSelection(eqId: string) {
    setRecSelectedEqIds((prev) =>
      prev.includes(eqId) ? prev.filter((id) => id !== eqId) : [...prev, eqId]
    )
  }

  async function handleRegisterSubmit() {
    if (!regItemId || !regBrand.trim() || !regModel.trim() || !regResponsibleId) {
      toast.error("Please fill in Item Master, Brand, Model Name, and Responsible Person.")
      return
    }
    setSubmitting(true)
    try {
      const res = await registerEquipment({
        itemMasterId: regItemId,
        brand: regBrand,
        modelName: regModel,
        equipmentType: regType,
        location: regLocation,
        responsibleId: regResponsibleId,
        purchaseOrderId: regPoId === "NONE" ? null : regPoId,
        minReference: selectedItemMaster?.latestMinNumber || null,
        registrationDate: regDate,
        inspectionFrequency: regInspFreq,
        inspectionCustomValue: regInspFreq === "CUSTOM" ? Number(regInspCustomVal) : null,
        inspectionCustomUnit: regInspFreq === "CUSTOM" ? regInspCustomUnit : null,
        calibrationFrequency: regCalFreq,
        calibrationCustomValue: regCalFreq === "CUSTOM" ? Number(regCalCustomVal) : null,
        calibrationCustomUnit: regCalFreq === "CUSTOM" ? regCalCustomUnit : null,
        additionalNotes: regNotes,
      })
      if (!res.success) {
        toast.error(res.error || "Failed to register equipment")
        return
      }
      toast.success(`Registered ${res.equipment?.equipmentId}`)
      setRegisterOpen(false)
      setRegItemId("")
      setRegBrand("")
      setRegModel("")
      setRegNotes("")
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCreateRecordSubmit() {
    if (recSelectedEqIds.length === 0) {
      toast.error("Select at least one Equipment ID.")
      return
    }
    setSubmitting(true)
    try {
      const res = await createMaintenanceRecord({
        equipmentIds: recSelectedEqIds,
        recordCategory: recCategory,
        type: recType,
        source: recSource,
        jobOrderId: recJobOrderId === "NONE" ? null : recJobOrderId,
      })
      if (!res.success) {
        toast.error(res.error || "Failed to create record")
        return
      }
      toast.success(`Draft ${res.record?.recordNumber} created (Equipment marked Under Maintenance)`)
      setCreateRecordOpen(false)
      setRecSelectedEqIds([])
      setActiveTab(recCategory === "CALIBRATION" ? "calibration" : "maintenance")
      if (res.record) {
        setSelectedRecord(res.record)
        setRecordModalOpen(true)
      }
      router.refresh()
    } finally {
      setSubmitting(false)
    }
  }

  function renderRecordsTable(records: any[], emptyLabel: string) {
    return (
      <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-3">Equipment ID(s)</th>
              <th className="px-4 py-3">Record N°</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Source</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Result</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {records.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-400">
                  {emptyLabel}
                </td>
              </tr>
            ) : (
              records.map((rec) => {
                const displayDate = rec.actualDate || rec.createdAt
                return (
                  <tr key={rec.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      <div className="flex flex-wrap gap-1">
                        {rec.equipments?.map((link: any) => (
                          <Link
                            key={link.id}
                            href={`/dashboard/maintenance/${link.equipment?.id}`}
                            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-[#1F4E54] hover:underline"
                          >
                            {link.equipment?.equipmentId}
                          </Link>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                      {rec.recordNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{rec.type}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{rec.source}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {format(new Date(displayDate), "dd/MM/yyyy")}
                    </td>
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
                          {rec.status === "DRAFT" ? "Fill / Approve" : "View"}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 px-2 text-xs"
                          onClick={() => window.open(`/api/maintenance/${rec.id}/pdf`, "_blank")}
                          title="Download PDF"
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
    )
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      {/* Page Header (Dual-Color ARC Style) */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black uppercase tracking-[0.4em] text-[#17686F]">
            ISO 9001 Asset Control
          </span>
          <div className="h-px w-8 bg-slate-200" />
          <span className="text-[10px] font-bold text-slate-400">Equipment & Calibration</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-black tracking-tight text-[#1e1b4b] leading-none">
          Maintenance{" "}
          <span className="bg-gradient-to-r from-[#17686F] to-[#008F72] text-transparent bg-clip-text">
            Management
          </span>
        </h1>
        <div className="flex items-center gap-3">
          <div className="h-1 w-8 bg-gradient-to-r from-[#17686F] to-[#008F72] rounded-full" />
          <p className="text-[#17686F]/70 text-[10px] font-black uppercase tracking-[0.2em] leading-none">
            Equipment Register, Preventive Maintenance & Calibration Tracking
          </p>
        </div>
      </div>

      {/* 6 KPI Stat Cards (Dual-Color ARC Tiles) */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: "Total Registered",
            sub: "Assets",
            value: initialData.kpis.totalRegistered,
            icon: Layers,
            iconBg: "bg-slate-100 text-slate-700",
            valueColor: "text-[#1D3534]",
            bar: "from-slate-600 to-slate-400",
          },
          {
            label: "Operational",
            sub: "Ready",
            value: initialData.kpis.operational,
            icon: ShieldCheck,
            iconBg: "bg-emerald-50 text-emerald-600",
            valueColor: "text-emerald-700",
            bar: "from-[#17686F] to-emerald-500",
          },
          {
            label: "Under Maintenance",
            sub: "In Progress",
            value: initialData.kpis.underMaintenance,
            icon: Wrench,
            iconBg: "bg-amber-50 text-amber-600",
            valueColor: "text-amber-700",
            bar: "from-amber-500 to-yellow-400",
          },
          {
            label: "Out of Service",
            sub: "Faulty",
            value: initialData.kpis.outOfService,
            icon: AlertTriangle,
            iconBg: "bg-rose-50 text-rose-600",
            valueColor: "text-rose-700",
            bar: "from-rose-600 to-red-400",
          },
          {
            label: "Due Soon",
            sub: "≤ 30 Days",
            value: initialData.kpis.dueSoon,
            icon: Clock,
            iconBg: "bg-orange-50 text-orange-600",
            valueColor: "text-orange-600",
            bar: "from-orange-500 to-amber-400",
          },
          {
            label: "Overdue",
            sub: "Action Req",
            value: initialData.kpis.overdue,
            icon: Activity,
            iconBg: "bg-red-50 text-red-600",
            valueColor: "text-red-600",
            bar: "from-red-600 to-rose-500",
          },
        ].map((tile) => {
          const TileIcon = tile.icon
          return (
            <div
              key={tile.label}
              className="group relative overflow-hidden rounded-[1.75rem] bg-white p-5 shadow-sm transition-all duration-300 hover:shadow-xl hover:shadow-slate-200/50 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-3">
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center shadow-sm ${tile.iconBg}`}
                >
                  <TileIcon className="h-5 w-5" />
                </div>
                <span className="text-[9px] font-bold uppercase tracking-widest text-slate-300">
                  {tile.sub}
                </span>
              </div>
              <p className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">
                {tile.label}
              </p>
              <div className={`text-3xl font-black tracking-tighter mt-1 ${tile.valueColor}`}>
                {String(tile.value).padStart(2, "0")}
              </div>
              <div className={`mt-3 h-1 w-full rounded-full bg-gradient-to-r ${tile.bar}`} />
            </div>
          )
        })}
      </div>

      {/* Tabs + Actions */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <TabsList className="bg-white border">
            <TabsTrigger value="register">Equipment Register</TabsTrigger>
            <TabsTrigger value="maintenance">
              Maintenance History ({initialData.maintenanceRecords.length})
            </TabsTrigger>
            <TabsTrigger value="calibration">
              Calibration History ({initialData.calibrationRecords.length})
            </TabsTrigger>
          </TabsList>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              className="bg-[#1F4E54] hover:bg-[#173d42] text-white"
              onClick={() => setRegisterOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Register Equipment
            </Button>
            <Button
              variant="outline"
              className="border-[#1F4E54] text-[#1F4E54] hover:bg-[#1F4E54]/5"
              onClick={() => setCreateRecordOpen(true)}
            >
              <Plus className="h-4 w-4 mr-1.5" />
              Create Maintenance Record
            </Button>
          </div>
        </div>

        <TabsContent value="register" className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search equipment by code, ID, brand, or name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 bg-white"
              />
            </div>

            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[210px] bg-white">
                <SelectValue placeholder="All equipment types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All equipment types</SelectItem>
                {equipmentTypes.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[190px] bg-white">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All statuses</SelectItem>
                <SelectItem value="OPERATIONAL">Operational</SelectItem>
                <SelectItem value="UNDER_MAINTENANCE">Under Maintenance</SelectItem>
                <SelectItem value="OUT_OF_SERVICE">Out of Service</SelectItem>
                <SelectItem value="DISPOSED">Disposed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Equipment Master Register Table */}
          <div className="rounded-xl border bg-white shadow-sm overflow-x-auto">
            <div className="border-b px-4 py-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Equipment Master Register</h2>
              <span className="text-xs text-slate-500">
                {filteredEquipments.length} of {initialData.equipments.length} items
              </span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-slate-50/80 text-left text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Item Code</th>
                  <th className="px-4 py-3">Designation</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Equipment ID</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Next Inspection</th>
                  <th className="px-4 py-3">Next Calibration</th>
                  <th className="px-4 py-3 text-right">Tag</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filteredEquipments.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                      No registered equipment found. Click &ldquo;+ Register Equipment&rdquo; to add one.
                    </td>
                  </tr>
                ) : (
                  filteredEquipments.map((eq) => (
                    <tr
                      key={eq.id}
                      onClick={() => router.push(`/dashboard/maintenance/${eq.id}`)}
                      className="cursor-pointer hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                        {eq.itemMaster?.itemCode}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-medium text-slate-900 line-clamp-2">
                          {eq.itemMaster?.description || `${eq.brand} ${eq.modelName}`}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {eq.brand} • {eq.modelName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{eq.equipmentType}</td>
                      <td className="px-4 py-3 font-mono text-xs font-bold text-[#1F4E54]">
                        {eq.equipmentId}
                      </td>
                      <td className="px-4 py-3 text-xs font-medium text-slate-700">{eq.location}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant="outline"
                          className={STATUS_STYLES[eq.status] || "bg-slate-100 text-slate-700"}
                        >
                          {STATUS_LABELS[eq.status] || eq.status}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <ScheduleCell date={eq.nextInspectionDate} health={eq.inspectionHealth} />
                      </td>
                      <td className="px-4 py-3">
                        <ScheduleCell date={eq.nextCalibrationDate} health={eq.calibrationHealth} />
                      </td>
                      <td
                        className="px-4 py-3 text-right"
                        onClick={(e) => {
                          e.stopPropagation()
                          window.open(`/api/maintenance/equipment/${eq.id}/label`, "_blank")
                        }}
                      >
                        <Button size="sm" variant="ghost" className="h-7 px-2" title="Print Label">
                          <Tag className="h-3.5 w-3.5 text-slate-600" />
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </TabsContent>

        <TabsContent value="maintenance">
          {renderRecordsTable(
            initialData.maintenanceRecords,
            "No maintenance records yet. Click '+ Create Maintenance Record' to log one."
          )}
        </TabsContent>

        <TabsContent value="calibration">
          {renderRecordsTable(
            initialData.calibrationRecords,
            "No calibration records yet. Click '+ Create Maintenance Record' and choose Calibration."
          )}
        </TabsContent>
      </Tabs>

      {/* Register Equipment Modal */}
      <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
        <DialogContent className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#1F4E54]">
              Register Equipment / Tool (ISO 9001)
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="space-y-1.5">
              <Label>Item Master Code *</Label>
              <Select value={regItemId} onValueChange={handleSelectItemMaster}>
                <SelectTrigger>
                  <SelectValue placeholder="Select an item from Item Master..." />
                </SelectTrigger>
                <SelectContent>
                  {initialData.itemMasters.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.itemCode} — {item.description || "No description"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedItemMaster && (
              <div className="rounded-lg border bg-slate-50 p-3 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-500">Category: </span>
                  {selectedItemMaster.category || "N/A"}
                </div>
                <div>
                  <span className="font-semibold text-slate-500">Unit: </span>
                  {selectedItemMaster.unit || "SET"}
                </div>
                <div className="col-span-2">
                  <span className="font-semibold text-slate-500">Description: </span>
                  {selectedItemMaster.description || "N/A"}
                </div>
                <div>
                  <span className="font-semibold text-slate-500">Latest MIN: </span>
                  {selectedItemMaster.latestMinNumber || "None"}
                </div>
                <div>
                  <span className="font-semibold text-slate-500">Datasheet: </span>
                  {selectedItemMaster.pdfUrl ? (
                    <a
                      href={selectedItemMaster.pdfUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#1F4E54] underline"
                    >
                      Open PDF <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    "None"
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Brand *</Label>
                <Input
                  placeholder="e.g. EWM"
                  value={regBrand}
                  onChange={(e) => setRegBrand(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Model Name *</Label>
                <Input
                  placeholder="e.g. Taurus XQ500 Synergic DW R1"
                  value={regModel}
                  onChange={(e) => setRegModel(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Equipment Type *</Label>
                <Select value={regType} onValueChange={setRegType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Machinery">Machinery</SelectItem>
                    <SelectItem value="Quality & Inspection Tools">Quality & Inspection Tools</SelectItem>
                    <SelectItem value="Lifting & Material Handling">Lifting & Material Handling</SelectItem>
                    <SelectItem value="Safety Equipment">Safety Equipment</SelectItem>
                    <SelectItem value="General Tools">General Tools</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Location *</Label>
                <Select value={regLocation} onValueChange={setRegLocation}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SHED 1">SHED 1</SelectItem>
                    <SelectItem value="SHED 2">SHED 2</SelectItem>
                    <SelectItem value="SHED 3">SHED 3</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Responsible Person *</Label>
                <Select value={regResponsibleId} onValueChange={setRegResponsibleId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee..." />
                  </SelectTrigger>
                  <SelectContent>
                    {initialData.employees.map((emp) => (
                      <SelectItem key={emp.id} value={emp.id}>
                        {emp.name} {emp.lastName || ""} ({emp.employeeCode})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Registration Date</Label>
                <Input type="date" value={regDate} onChange={(e) => setRegDate(e.target.value)} />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label>LPO Reference (Optional)</Label>
                <Select value={regPoId} onValueChange={setRegPoId}>
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">None</SelectItem>
                    {suggestedPos.map((po) => (
                      <SelectItem key={po.id} value={po.id}>
                        {po.poNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Schedules */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Inspection Schedule *</Label>
                <Select
                  value={regInspFreq}
                  onValueChange={(v) => setRegInspFreq(v as ScheduleFrequency)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {regInspFreq === "CUSTOM" && (
                  <div className="flex gap-2 pt-1">
                    <Input
                      type="number"
                      min={1}
                      value={regInspCustomVal}
                      onChange={(e) => setRegInspCustomVal(e.target.value)}
                      className="w-20"
                    />
                    <Select
                      value={regInspCustomUnit}
                      onValueChange={(v) => setRegInspCustomUnit(v as CustomUnit)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DAYS">Days</SelectItem>
                        <SelectItem value="WEEKS">Weeks</SelectItem>
                        <SelectItem value="MONTHS">Months</SelectItem>
                        <SelectItem value="YEARS">Years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Calibration Schedule *</Label>
                <Select
                  value={regCalFreq}
                  onValueChange={(v) => setRegCalFreq(v as ScheduleFrequency)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {FREQUENCIES.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {regCalFreq === "CUSTOM" && (
                  <div className="flex gap-2 pt-1">
                    <Input
                      type="number"
                      min={1}
                      value={regCalCustomVal}
                      onChange={(e) => setRegCalCustomVal(e.target.value)}
                      className="w-20"
                    />
                    <Select
                      value={regCalCustomUnit}
                      onValueChange={(v) => setRegCalCustomUnit(v as CustomUnit)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="DAYS">Days</SelectItem>
                        <SelectItem value="WEEKS">Weeks</SelectItem>
                        <SelectItem value="MONTHS">Months</SelectItem>
                        <SelectItem value="YEARS">Years</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Additional Notes / Applicable Standard</Label>
              <Textarea
                rows={2}
                placeholder="Applicable standard, serial number, extra notes..."
                value={regNotes}
                onChange={(e) => setRegNotes(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRegisterOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#1F4E54] hover:bg-[#173d42] text-white"
              onClick={handleRegisterSubmit}
              disabled={submitting}
            >
              + Register
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Maintenance / Calibration Record Modal */}
      <Dialog open={createRecordOpen} onOpenChange={setCreateRecordOpen}>
        <DialogContent className="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xl max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold text-[#1F4E54]">
              Create Maintenance / Calibration Record
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2 text-sm">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Record Category</Label>
                <Select
                  value={recCategory}
                  onValueChange={(v) => setRecCategory(v as "MAINTENANCE" | "CALIBRATION")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                    <SelectItem value="CALIBRATION">Calibration</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select
                  value={recType}
                  onValueChange={(v) => setRecType(v as "PREVENTIVE" | "CORRECTIVE")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PREVENTIVE">Preventive</SelectItem>
                    <SelectItem value="CORRECTIVE">Corrective</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Source</Label>
                <Select
                  value={recSource}
                  onValueChange={(v) => setRecSource(v as "INTERNAL" | "EXTERNAL")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="INTERNAL">Internal</SelectItem>
                    <SelectItem value="EXTERNAL">External</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Linked Internal Job Order (Optional)</Label>
              <Select value={recJobOrderId} onValueChange={setRecJobOrderId}>
                <SelectTrigger>
                  <SelectValue placeholder="None" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NONE">None</SelectItem>
                  {initialData.jobOrders.map((jo) => (
                    <SelectItem key={jo.id} value={jo.id}>
                      {jo.jobOrderNumber || jo.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>
                Select Equipment ID(s) *{" "}
                <span className="text-[11px] font-normal text-slate-500">
                  (Grouping allowed only for same Item Master code)
                </span>
              </Label>
              <div className="max-h-56 overflow-y-auto rounded-lg border divide-y">
                {activeEquipments.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-400">
                    No active equipment available.
                  </div>
                ) : (
                  activeEquipments.map((eq) => {
                    const isSelected = recSelectedEqIds.includes(eq.id)
                    const isDisabled =
                      lockedItemMasterId !== null && eq.itemMasterId !== lockedItemMasterId
                    return (
                      <button
                        type="button"
                        key={eq.id}
                        disabled={isDisabled}
                        onClick={() => toggleEquipmentSelection(eq.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? "bg-[#1F4E54]/10 text-[#1F4E54] font-semibold"
                            : isDisabled
                            ? "opacity-40 cursor-not-allowed bg-slate-50"
                            : "hover:bg-slate-50"
                        }`}
                      >
                        <div>
                          <div className="font-mono font-bold">{eq.equipmentId}</div>
                          <div className="text-[11px] text-slate-500">
                            {eq.brand} {eq.modelName} • {eq.location}
                          </div>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-[#1F4E54]" />}
                      </button>
                    )
                  })
                )}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateRecordOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-[#1F4E54] hover:bg-[#173d42] text-white"
              onClick={handleCreateRecordSubmit}
              disabled={submitting || recSelectedEqIds.length === 0}
            >
              Create Draft Record
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Draft / Approve / View Record Modal */}
      <MaintenanceRecordModal
        open={recordModalOpen}
        onOpenChange={setRecordModalOpen}
        record={selectedRecord}
        jobOrders={initialData.jobOrders}
        onSaved={() => router.refresh()}
      />
    </div>
  )
}
