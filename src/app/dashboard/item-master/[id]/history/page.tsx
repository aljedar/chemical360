import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { History, ShoppingCart, Tag, ArrowLeft } from "lucide-react"
import { PageHeader } from "@/components/layout/page-header"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

export default async function ItemHistoryPage({ params }: { params: { id: string } }) {
  const item = await prisma.itemMaster.findUnique({
    where: { id: params.id }
  })

  if (!item) notFound()

  // Fetch purchasing history
  const purchases = await prisma.purchaseOrderItem.findMany({
    where: { itemMasterId: item.id },
    include: {
      purchaseOrder: {
        include: { supplier: true }
      }
    },
    orderBy: { purchaseOrder: { createdAt: 'desc' } }
  })

  // Fetch sales history
  const sales = await prisma.quotationItem.findMany({
    where: { itemCode: item.itemCode },
    include: {
      quotation: {
        include: { enquiry: { include: { client: true } } }
      }
    },
    orderBy: { quotation: { createdAt: 'desc' } }
  })

  const totalSpent = purchases.reduce((sum, p) => sum + (p.qty * p.unitCost), 0)
  const totalRevenue = sales.reduce((sum, s) => sum + (s.qty * s.unitPrice), 0)

  return (
    <div className="p-8 space-y-12 pb-24 max-w-7xl mx-auto">
      <div className="flex items-center gap-6">
        <Link href={`/dashboard/item-master/${item.id}`}>
          <Button variant="ghost" className="h-12 w-12 rounded-2xl bg-white shadow-sm border border-slate-100 hover:bg-slate-50 transition-all p-0">
             <ArrowLeft className="h-5 w-5 text-slate-400" />
          </Button>
        </Link>
        <PageHeader 
          tagline="Traceability & Analytics"
          title={`History: ${item.itemCode}`}
          description={`Full lifecycle for ${item.description || "Item"}`}
          icon={History}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-4 mb-2">
            <div className="h-12 w-12 rounded-xl bg-orange-50 flex items-center justify-center text-orange-500">
              <ShoppingCart className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Spent</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2 })} AED</h3>
            </div>
          </div>
        </div>
        <div className="bg-white p-8 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50">
          <div className="flex items-center gap-4 mb-2">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-500">
              <Tag className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Revenue</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} AED</h3>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-8">
        {/* Purchases Table */}
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center gap-3">
             <ShoppingCart className="h-5 w-5 text-orange-500" />
             <h2 className="text-sm font-black uppercase tracking-widest text-[#1D3534]">Purchase History</h2>
          </div>
          <div className="p-0">
             <Table>
                <TableHeader className="bg-slate-50/50">
                   <TableRow className="border-0 hover:bg-transparent">
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-8 h-12">Date</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">PO Reference</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Supplier</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Qty</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12 text-right pr-8">Unit Cost</TableHead>
                   </TableRow>
                </TableHeader>
                <TableBody>
                   {purchases.map((p) => (
                     <TableRow key={p.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="pl-8 py-4 text-xs font-bold text-slate-500">
                          {p.purchaseOrder.createdAt.toLocaleDateString()}
                        </TableCell>
                        <TableCell className="py-4 font-black text-[#17686F]">{p.purchaseOrder.poNumber}</TableCell>
                        <TableCell className="py-4 font-bold text-[#1D3534]">{p.purchaseOrder.supplier?.name || "Unknown"}</TableCell>
                        <TableCell className="py-4 font-bold text-slate-600">{p.qty}</TableCell>
                        <TableCell className="py-4 text-right pr-8 font-black text-[#1D3534]">
                          {p.unitCost.toLocaleString(undefined, { minimumFractionDigits: 2 })} AED
                        </TableCell>
                     </TableRow>
                   ))}
                   {purchases.length === 0 && (
                     <TableRow>
                       <TableCell colSpan={5} className="h-32 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">No purchases recorded</TableCell>
                     </TableRow>
                   )}
                </TableBody>
             </Table>
          </div>
        </div>

        {/* Sales Table */}
        <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 overflow-hidden">
          <div className="p-8 border-b border-slate-50 flex items-center gap-3">
             <Tag className="h-5 w-5 text-emerald-500" />
             <h2 className="text-sm font-black uppercase tracking-widest text-[#1D3534]">Sales & Quotation History</h2>
          </div>
          <div className="p-0">
             <Table>
                <TableHeader className="bg-slate-50/50">
                   <TableRow className="border-0 hover:bg-transparent">
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 pl-8 h-12">Date</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Client</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12">Qty</TableHead>
                      <TableHead className="text-[10px] font-black uppercase tracking-widest text-slate-400 h-12 text-right pr-8">Unit Price</TableHead>
                   </TableRow>
                </TableHeader>
                <TableBody>
                   {sales.map((s) => (
                     <TableRow key={s.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                        <TableCell className="pl-8 py-4 text-xs font-bold text-slate-500">
                          {s.quotation.createdAt.toLocaleDateString()}
                        </TableCell>
                        <TableCell className="py-4 font-bold text-[#1D3534]">{s.quotation.enquiry.client.name}</TableCell>
                        <TableCell className="py-4 font-bold text-slate-600">{s.qty}</TableCell>
                        <TableCell className="py-4 text-right pr-8 font-black text-[#1D3534]">
                          {s.unitPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })} AED
                        </TableCell>
                     </TableRow>
                   ))}
                   {sales.length === 0 && (
                     <TableRow>
                       <TableCell colSpan={4} className="h-32 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">No sales recorded</TableCell>
                     </TableRow>
                   )}
                </TableBody>
             </Table>
          </div>
        </div>
      </div>
    </div>
  )
}
