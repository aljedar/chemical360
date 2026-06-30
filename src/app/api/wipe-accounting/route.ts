import { prisma } from "@/lib/prisma"
import { NextResponse } from "next/server"

export async function GET(request: Request) {
  // Simple protection: require a secret key to prevent accidental wipes by anyone finding this URL
  const { searchParams } = new URL(request.url)
  const key = searchParams.get('key')
  
  if (key !== 'reset123') {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 })
  }

  try {
    let deletedVendorPayments = 0;
    let deletedPaymentReceipts = 0;
    let deletedVendorBills = 0;
    let deletedJournalLines = 0;
    let deletedJournalEntries = 0;
    let deletedLedgerAccounts = 0;

    // Delete in reverse dependency order
    const vp = await prisma.vendorPayment.deleteMany({});
    deletedVendorPayments = vp.count;

    const pr = await prisma.paymentReceipt.deleteMany({});
    deletedPaymentReceipts = pr.count;

    const vb = await prisma.vendorBill.deleteMany({});
    deletedVendorBills = vb.count;

    const jl = await prisma.journalLine.deleteMany({});
    deletedJournalLines = jl.count;

    const je = await prisma.journalEntry.deleteMany({});
    deletedJournalEntries = je.count;

    const la = await prisma.ledgerAccount.deleteMany({});
    deletedLedgerAccounts = la.count;

    return NextResponse.json({ 
      success: true, 
      message: "Accounting data completely wiped and reset",
      stats: {
        deletedVendorPayments,
        deletedPaymentReceipts,
        deletedVendorBills,
        deletedJournalLines,
        deletedJournalEntries,
        deletedLedgerAccounts
      }
    })
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
