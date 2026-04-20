/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { ClientsTable } from "@/components/contacts/../../components/clients/clients-table"

export default async function ClientsPage() {
  try {
    // We use Raw SQL because the current Prisma Client is out of sync and keeps trying to fetch the dropped 'contact' column.
    // This SQL query manual retrieves exactly what we need for the table.
    const clientsRaw = await prisma.$queryRaw`
      SELECT 
        c.id, 
        c.name, 
        c."clientCode", 
        c.trn, 
        c.country, 
        c.category, 
        c.email,
        c.phone,
        c.website, 
        c."createdAt",
        COALESCE((
          SELECT SUM(i.amount)
          FROM "Invoice" i
          JOIN "JobOrder" jo ON i."jobOrderId" = jo.id
          JOIN "Quotation" q ON jo."quotationId" = q.id
          JOIN "Enquiry" e ON q."enquiryId" = e.id
          WHERE e."clientId" = c.id AND i.status = 'PAID'
        ), 0) as revenue
      FROM "Client" c
      ORDER BY c."createdAt" DESC
    `

    const formattedClients = (clientsRaw as any[]).map(c => ({
      ...c,
      clientCode: c.clientCode || null,
      trn: c.trn || null,
      revenue: Number(c.revenue)
    }))

    return <ClientsTable clients={formattedClients} />
  } catch (error) {
    console.error("Critical Client Registry Error:", error)
    return (
      <div className="p-10 text-center bg-white rounded-3xl shadow-xl">
        <h2 className="text-xl font-black text-rose-500 uppercase tracking-widest mb-4">Database Synchronization Required</h2>
        <p className="text-slate-500 mb-6">The system architecture is being updated. Please contact support or retry in a moment.</p>
        <pre className="text-[10px] text-slate-400 bg-slate-50 p-4 rounded-xl overflow-auto text-left">{(error as any).message}</pre>
      </div>
    )
  }
}
