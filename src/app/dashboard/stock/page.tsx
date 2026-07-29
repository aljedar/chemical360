/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { 
  ArrowDownRight, 
  ArrowUpRight, 
  History, 
  PackagePlus, 
  Box, 
  Package, 
  Plus, 
  Minus, 
  RefreshCw,
  FileText,
  Boxes,
  Activity,
  ChevronRight
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import Link from "next/link"

import { PageHeader } from "@/components/layout/page-header"
import { getInventoryRegistry } from "@/app/actions/inventory"
import { GRNProcessDialog } from "@/components/stock/grn-process-dialog"
import { MINProcessDialog } from "@/components/stock/min-process-dialog"
import { StockAdjustmentDialog } from "@/components/stock/stock-adjustment-dialog"
import { ItemDetailTraceabilityDialog } from "@/components/stock/item-traceability-dialog"
import { InventoryRegistryTable } from "@/components/stock/inventory-registry-table"
import { RegisterMaterialDialog } from "@/components/stock/register-material-dialog"
import { ReportDownloadButton } from "@/components/stock/report-download-button"
import { LiveStockFeed } from "@/components/stock/live-stock-feed"
import { cn } from "@/lib/utils"

export const dynamic = "force-dynamic"

export default async function StockDashboardPage() {
  const [registry, movements, grnReports, minReports, adjustmentReports, employees] = await Promise.all([
    getInventoryRegistry(),
    prisma.stockMovement.findMany({
      orderBy: { date: 'desc' },
      take: 50,
      include: {
        itemMaster: true,
        batch: true
      }
    }),
    prisma.goodsReceiptNotice.findMany({
      orderBy: { receivedAt: 'desc' },
      take: 50,
      include: {
        purchaseOrder: {
          include: { supplier: true }
        },
        items: {
          include: {
            poItem: true
          }
        }
      }
    }),
    prisma.materialIssueNotice.findMany({
      orderBy: { date: 'desc' },
      take: 50,
      include: {
        items: {
          include: {
            item: true
          }
        }
      }
    }),
    prisma.stockAdjustment.findMany({
      orderBy: { date: 'desc' },
      take: 50,
      include: {
        items: {
          include: {
            item: true
          }
        }
      }
    }),
    prisma.employee.findMany({
      select: { id: true, name: true, employeeCode: true, department: true },
      orderBy: { name: 'asc' }
    })
  ])

  return (
    <div className="space-y-8 py-8 px-10 bg-slate-50/30 min-h-screen">
      <PageHeader 
        tagline="Inventory & Material Matrix"
        title="Stock Control"
        description="Precision tracking of raw materials and enterprise hardware assets."
        icon={Box}
      >
        <div className="flex items-center gap-4">
           <div className="flex bg-white p-1 rounded-2xl border border-slate-100 shadow-sm">
              <GRNProcessDialog employees={employees} customTrigger={
                <Button variant="ghost" className="rounded-xl h-10 px-4 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-[#17686F] hover:bg-[#17686F]/5 transition-all">
                   <PackagePlus className="h-4 w-4 mr-2" /> Add Stock (GRN)
                </Button>
              } />
              <MINProcessDialog employees={employees} customTrigger={
                <Button variant="ghost" className="rounded-xl h-10 px-4 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-rose-500 hover:bg-rose-50/50 transition-all">
                   <Minus className="h-4 w-4 mr-2" /> Release (MIN)
                </Button>
              } />
              <StockAdjustmentDialog employees={employees} customTrigger={
                <Button variant="ghost" className="rounded-xl h-10 px-4 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-amber-500 hover:bg-amber-50/50 transition-all">
                   <RefreshCw className="h-3.5 w-3.5 mr-2" /> Adjust
                </Button>
              } />
           </div>
           <Link href="/dashboard/item-master">
             <Button className="rounded-2xl h-12 border border-slate-200 bg-white text-slate-400 font-black uppercase tracking-widest text-[9px] px-8 hover:text-[#17686F] hover:border-[#17686F]/30 transition-all shadow-sm">
                Register SKU
             </Button>
           </Link>
        </div>
      </PageHeader>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
           <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
              <div className="px-10 py-8 bg-[#F8F9FA]/50 border-b border-slate-50 flex items-center justify-between">
                 <div className="flex items-center gap-5">
                    <div className="h-12 w-12 bg-[#17686F] rounded-2xl text-white flex items-center justify-center shadow-lg shadow-[#17686F]/20">
                       <Boxes className="w-6 h-6" />
                    </div>
                    <div>
                       <h3 className="text-xl font-black text-[#1D3534] tracking-tight leading-none">In-Stock Material</h3>
                       <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">Active Registry</p>
                    </div>
                 </div>
                 <Badge variant="outline" className="px-4 py-2 rounded-xl border-slate-100 bg-white text-slate-500 font-bold text-[10px] tracking-widest shadow-sm">
                    {registry.length} SKU TOTAL
                 </Badge>
              </div>
              
              <InventoryRegistryTable registry={registry} />
           </div>

           <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
              <Tabs defaultValue="grn" className="w-full">
                 <div className="px-10 pt-8 flex items-center justify-between border-b border-slate-50 bg-[#F8F9FA]/30">
                    <div className="flex items-center gap-5 pb-6">
                       <div className="h-12 w-12 bg-white border border-slate-100 rounded-2xl text-slate-400 flex items-center justify-center shadow-sm">
                          <FileText className="w-6 h-6" />
                       </div>
                       <div>
                          <div className="flex items-center gap-3">
                            <h3 className="text-xl font-black text-[#1D3534] tracking-tight leading-none">Traceability Ledger</h3>
                            <Link href="/dashboard/stock/traceability">
                              <Badge variant="outline" className="bg-white hover:bg-slate-50 cursor-pointer text-[#17686F] border-slate-200">
                                View Full Page <ChevronRight className="w-3 h-3 ml-1" />
                              </Badge>
                            </Link>
                          </div>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">Historical Records</p>
                       </div>
                    </div>
                     <TabsList className="bg-slate-100/50 p-1 rounded-2xl border border-slate-100 mb-6">
                        <TabsTrigger value="grn" className="rounded-xl px-6 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">GRN Reports</TabsTrigger>
                        <TabsTrigger value="min" className="rounded-xl px-6 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">MIN Reports</TabsTrigger>
                        <TabsTrigger value="adj" className="rounded-xl px-6 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">Adjustments</TabsTrigger>
                     </TabsList>
                 </div>

                 <TabsContent value="grn" className="m-0">
                    <Table>
                       <TableHeader className="bg-slate-50/30">
                          <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest pl-10">GRN Ref</TableHead>
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">PO Reference</TableHead>
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">Supplier</TableHead>
                             <TableHead className="text-right text-slate-400 font-black uppercase text-[9px] tracking-widest pr-10">Actions</TableHead>
                          </TableRow>
                       </TableHeader>
                       <TableBody>
                          {grnReports.map((report) => (
                             <TableRow key={report.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                                <TableCell className="pl-10 font-black text-[12px] text-[#17686F] tracking-tighter">{report.grnNumber}</TableCell>
                                <TableCell className="font-bold text-sm text-slate-600">{report.purchaseOrder?.poNumber || "No PO"}</TableCell>
                                <TableCell className="font-bold text-[11px] text-slate-400 uppercase tracking-tight">{report.purchaseOrder?.supplier?.name || "No Supplier"}</TableCell>
                                <TableCell className="text-right pr-10">
                                   <div className="flex items-center justify-end gap-4">
                                       <span className="font-bold text-[11px] text-slate-300 uppercase">
                                          {report.receivedAt ? new Date(report.receivedAt).toLocaleDateString('en-GB') : "N/A"}
                                       </span>
                                       <ReportDownloadButton type="GRN" data={report} />
                                    </div>
                                </TableCell>
                             </TableRow>
                          ))}
                       </TableBody>
                    </Table>
                 </TabsContent>

                 <TabsContent value="min" className="m-0">
                    <Table>
                       <TableHeader className="bg-slate-50/30">
                          <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest pl-10">MIN Ref</TableHead>
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">Destination / Link</TableHead>
                             <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">Requested By</TableHead>
                             <TableHead className="text-right text-slate-400 font-black uppercase text-[9px] tracking-widest pr-10">Actions</TableHead>
                          </TableRow>
                       </TableHeader>
                       <TableBody>
                          {minReports.map((report) => (
                             <TableRow key={report.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                                <TableCell className="pl-10 font-black text-[12px] text-rose-500 tracking-tighter">{report.minNumber}</TableCell>
                                <TableCell>
                                   <Badge variant="outline" className="rounded-lg border-slate-200 text-[9px] font-bold uppercase tracking-widest px-3 py-1 bg-white">
                                      {report.linkType}: {report.linkId || 'MRO'}
                                   </Badge>
                                </TableCell>
                                <TableCell className="font-bold text-sm text-slate-600">{report.requestedBy}</TableCell>
                                <TableCell className="text-right pr-10">
                                   <div className="flex items-center justify-end gap-4">
                                       <span className="font-bold text-[11px] text-slate-300 uppercase">
                                          {new Date(report.date).toLocaleDateString('en-GB')}
                                       </span>
                                       <ReportDownloadButton type="MIN" data={report} />
                                    </div>
                                </TableCell>
                             </TableRow>
                          ))}
                       </TableBody>
                    </Table>
                 </TabsContent>

                  <TabsContent value="adj" className="m-0">
                     <Table>
                        <TableHeader className="bg-slate-50/30">
                           <TableRow className="hover:bg-transparent border-b border-slate-50 h-16">
                              <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest pl-10">ADJ Ref</TableHead>
                              <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">Reason / Note</TableHead>
                              <TableHead className="text-slate-400 font-black uppercase text-[9px] tracking-widest">Authorized By</TableHead>
                              <TableHead className="text-right text-slate-400 font-black uppercase text-[9px] tracking-widest pr-10">Date</TableHead>
                           </TableRow>
                        </TableHeader>
                        <TableBody>
                           {adjustmentReports.map((report) => (
                              <TableRow key={report.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                                 <TableCell className="pl-10 font-black text-[12px] text-amber-600 tracking-tighter">{report.adjNumber}</TableCell>
                                 <TableCell className="font-bold text-sm text-slate-600">{report.remarks || "Stock Re-alignment"}</TableCell>
                                 <TableCell className="font-bold text-[11px] text-slate-400 uppercase tracking-tight">{report.issuedBy || "System"}</TableCell>
                                 <TableCell className="text-right pr-10">
                                    <span className="font-bold text-[11px] text-slate-300 uppercase">
                                       {new Date(report.date).toLocaleDateString('en-GB')}
                                    </span>
                                 </TableCell>
                              </TableRow>
                           ))}
                        </TableBody>
                     </Table>
                  </TabsContent>
              </Tabs>
           </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           <LiveStockFeed movements={movements} />
        </div>
      </div>
    </div>
  )
}
