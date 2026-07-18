import { prisma } from "@/lib/prisma"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { FileText, ArrowLeft } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/layout/page-header"
import { ReportDownloadButton } from "@/components/stock/report-download-button"
import Link from "next/link"

export const dynamic = "force-dynamic"

export default async function TraceabilityLedgerPage() {
  const [grnReports, minReports] = await Promise.all([
    prisma.goodsReceiptNotice.findMany({
      orderBy: { receivedAt: 'desc' },
      include: {
        purchaseOrder: {
          include: { supplier: true }
        },
        items: {
          include: { poItem: true }
        }
      }
    }),
    prisma.materialIssueNotice.findMany({
      orderBy: { date: 'desc' },
      include: {
        items: {
          include: { item: true }
        }
      }
    })
  ])

  return (
    <div className="p-8 space-y-10 pb-24 min-h-screen bg-slate-50/30">
      <div className="flex items-center gap-4">
        <Link href="/dashboard/stock" className="flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-[#1D3534] hover:border-slate-300 transition-all shadow-sm">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <PageHeader 
          tagline="Traceability Ledger"
          title="Full Document History"
          description="Complete records of all Goods Receipt Notices and Material Issue Notices."
          icon={FileText}
        />
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <Tabs defaultValue="grn" className="w-full">
          <div className="px-10 pt-8 flex items-center justify-between border-b border-slate-50 bg-[#F8F9FA]/30">
            <div className="flex items-center gap-5 pb-6">
              <div className="h-12 w-12 bg-white border border-slate-100 rounded-2xl text-slate-400 flex items-center justify-center shadow-sm">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-black text-[#1D3534] tracking-tight leading-none">Complete Ledger</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-2">All Historical Records</p>
              </div>
            </div>
            <TabsList className="bg-slate-100/50 p-1 rounded-2xl border border-slate-100 mb-6">
              <TabsTrigger value="grn" className="rounded-xl px-8 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">GRN Reports ({grnReports.length})</TabsTrigger>
              <TabsTrigger value="min" className="rounded-xl px-8 text-[10px] font-black uppercase tracking-widest data-[state=active]:bg-[#17686F] data-[state=active]:text-white transition-all">MIN Reports ({minReports.length})</TabsTrigger>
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
                {grnReports.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">No GRN records found</TableCell>
                  </TableRow>
                )}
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
                {minReports.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4} className="h-32 text-center text-slate-400 font-bold text-xs uppercase tracking-widest">No MIN records found</TableCell>
                  </TableRow>
                )}
                {minReports.map((report) => (
                  <TableRow key={report.id} className="hover:bg-slate-50/50 transition-all border-b border-slate-50 group h-20">
                    <TableCell className="pl-10 font-black text-[12px] text-rose-500 tracking-tighter">{report.minNumber}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className="rounded-lg border-slate-200 text-[9px] font-bold uppercase tracking-widest px-3 py-1 bg-white">
                        {report.linkType}: {report.linkId || 'MRO'}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-bold text-[11px] text-slate-500 uppercase tracking-tight">{report.requestedBy}</TableCell>
                    <TableCell className="text-right pr-10">
                      <div className="flex items-center justify-end gap-4">
                        <span className="font-bold text-[11px] text-slate-300 uppercase">
                          {report.date ? new Date(report.date).toLocaleDateString('en-GB') : "N/A"}
                        </span>
                        <ReportDownloadButton type="MIN" data={report} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
