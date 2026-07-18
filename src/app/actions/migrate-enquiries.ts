import { prisma } from "@/lib/prisma"
import { generateUniqueShortcode } from "@/lib/shortcode"
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function migrateEnquiryNumbers() {
    const session = await getServerSession(authOptions);
    if (!session) throw new Error("Unauthorized");
  try {
    const clients = await prisma.client.findMany({
      where: { isDeleted: false },
      orderBy: { createdAt: 'asc' }
    })

    const taken = new Set<string>()
    const clientCodes = new Map<string, string>()

    for (const c of clients) {
      const code = generateUniqueShortcode(c.name, taken)
      taken.add(code)
      clientCodes.set(c.id, code)
    }

    const enquiries = await prisma.enquiry.findMany({
      include: { client: true }
    })

    let updatedCount = 0
    for (const eq of enquiries) {
      const code = clientCodes.get(eq.clientId) || "UNK"
      
      // If the enquiry number contains the old numeric clientCode (like 1205xxxx)
      // or if it doesn't match the new code, we format it.
      // E.g. ENQ/12050001/26/001 -> ENQ/TOT/26/001
      const parts = eq.enquiryNumber.split("/")
      if (parts.length >= 4 && (parts[1].startsWith("1205") || parts[1].startsWith("1200") || parts[1] !== code)) {
        parts[1] = code
        const newNumber = parts.join("/")
        
        await prisma.enquiry.update({
          where: { id: eq.id },
          data: { enquiryNumber: newNumber }
        })
        updatedCount++
      }
    }

    const quotations = await prisma.quotation.findMany()
    let updatedQuotes = 0
    for (const q of quotations) {
      if (q.quotationNumber && q.quotationNumber.includes(" REV")) {
        const parts = q.quotationNumber.split(" REV")
        const currentRev = parseInt(parts[1], 10)
        const expectedRev = q.version - 1
        if (!isNaN(currentRev) && currentRev !== expectedRev) {
          const newQtnNo = `${parts[0]} REV${expectedRev}`
          await prisma.quotation.update({
            where: { id: q.id },
            data: { quotationNumber: newQtnNo }
          })
          updatedQuotes++
        }
      }
    }

    console.log(`Successfully migrated ${updatedCount} enquiry numbers and ${updatedQuotes} quotation numbers.`)
    return { success: true, migrated: updatedCount, migratedQuotes: updatedQuotes }
  } catch (e: any) {
    console.error("Migration failed:", e)
    return { success: false, error: e.message }
  }
}
