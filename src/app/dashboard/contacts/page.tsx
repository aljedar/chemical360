/* eslint-disable @typescript-eslint/no-explicit-any */
import { prisma } from "@/lib/prisma"
import { ContactsTable } from "@/components/contacts/contacts-table"

export default async function ContactsPage() {
  try {
    // Attempt standard prisma query
    const rawResults = await (prisma as any).contact.findMany({
      include: {
        client: {
          select: {
            name: true,
            clientCode: true
          }
        }
      },
      orderBy: { createdAt: "desc" },
      take: 50
    })

    const contacts = (rawResults as any[]).map(rc => ({
      ...rc,
      type: rc.type || "LEAD",
      companyName: rc.companyName,
      client: rc.client || null
    }))

    return <ContactsTable contacts={contacts} />
  } catch (error) {
    console.error("Standard query failed, trying raw SQL fallback:", error)
    
    // Fallback to Raw SQL if prisma client is out of sync
    const rawContacts = await (prisma as any).$queryRaw`
      SELECT c.*, cl.name as "clientName", cl."clientCode" as "clientCode"
      FROM "Contact" c
      LEFT JOIN "Client" cl ON c."clientId" = cl.id
      ORDER BY c."createdAt" DESC
      LIMIT 50
    `
    
    const formatted = (rawContacts as any[]).map(rc => ({
      id: rc.id,
      name: rc.name,
      email: rc.email,
      phone: rc.phone,
      designation: rc.designation,
      type: rc.type || "LEAD",
      companyName: rc.companyName,
      client: rc.clientName ? {
        name: rc.clientName,
        clientCode: rc.clientCode
      } : null
    }))

    return <ContactsTable contacts={formatted} />
  }
}
