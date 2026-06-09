import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    let deletedEnquiries = 0;
    let deletedQuotations = 0;
    let deletedJobOrders = 0;
    let deletedInvoices = 0;
    let deletedDOs = 0;

    const testEnquiries = await prisma.enquiry.findMany({
      where: {
        OR: [
          { description: { contains: 'test', mode: 'insensitive' } },
          { reviewNotes: { contains: 'test', mode: 'insensitive' } },
          { enquiryNumber: { contains: 'test', mode: 'insensitive' } }
        ]
      }
    })
    for (const e of testEnquiries) {
      try {
        await prisma.enquiry.delete({ where: { id: e.id } })
        deletedEnquiries++;
      } catch (err) {}
    }

    const testQuotations = await prisma.quotation.findMany({
      where: {
        OR: [
          { remarks: { contains: 'test', mode: 'insensitive' } },
          { approvalComments: { contains: 'test', mode: 'insensitive' } }
        ]
      }
    })
    for (const q of testQuotations) {
      try { 
        await prisma.quotation.delete({ where: { id: q.id } }) 
        deletedQuotations++;
      } catch(e) {}
    }

    const testJobOrders = await prisma.jobOrder.findMany({
      where: {
        OR: [
          { clientPurchaseOrder: { contains: 'test', mode: 'insensitive' } },
          { operations: { contains: 'test', mode: 'insensitive' } }
        ]
      }
    })
    for (const jo of testJobOrders) {
      try { 
        await prisma.jobOrder.delete({ where: { id: jo.id } }) 
        deletedJobOrders++;
      } catch(e) {}
    }

    const testInvoices = await prisma.invoice.findMany({
      where: { remarks: { contains: 'test', mode: 'insensitive' } }
    })
    for (const inv of testInvoices) {
      try { 
        await prisma.invoice.delete({ where: { id: inv.id } }) 
        deletedInvoices++;
      } catch(e) {}
    }

    const testDOs = await prisma.deliveryOrder.findMany({
      where: { remarks: { contains: 'test', mode: 'insensitive' } }
    })
    for (const d of testDOs) {
      try { 
        await prisma.deliveryOrder.delete({ where: { id: d.id } }) 
        deletedDOs++;
      } catch(e) {}
    }

    return NextResponse.json({ 
      success: true, 
      message: "Test data wiped successfully",
      stats: {
        deletedEnquiries,
        deletedQuotations,
        deletedJobOrders,
        deletedInvoices,
        deletedDOs
      }
    })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
