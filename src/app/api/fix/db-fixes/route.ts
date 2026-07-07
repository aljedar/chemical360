import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

// ONE-TIME fix route — DELETE this file after running once
// Hit: GET /api/fix/db-fixes
export async function GET() {
  const log: string[] = []

  try {
    // 1. Fix any supplier with status APPROVED → ACTIVE
    const approvedSuppliers = await prisma.supplier.findMany({ where: { status: "APPROVED" } })
    for (const s of approvedSuppliers) {
      await prisma.supplier.update({ where: { id: s.id }, data: { status: "ACTIVE" } })
      log.push(`✔ Supplier "${s.name}" → ACTIVE`)
    }

    // 2. Ensure Main Bank Account exists (for PDC clearing)
    const mainBank = await prisma.ledgerAccount.upsert({
      where:  { accountNumber: "1100" },
      update: { name: "Main Bank Account", subType: "BANK", isActive: true },
      create: { accountNumber: "1100", name: "Main Bank Account", type: "ASSET", subType: "BANK", isActive: true }
    })
    log.push(`✔ Main Bank Account (${mainBank.accountNumber}) ready`)

    // 3. Ensure PDC Received account subType is CURRENT_ASSET (not BANK — it's a holding account, not clearing target)
    const pdcAcc = await prisma.ledgerAccount.findFirst({
      where: { name: { contains: "PDC Received", mode: "insensitive" } }
    })
    if (pdcAcc && pdcAcc.subType === "BANK") {
      await prisma.ledgerAccount.update({ where: { id: pdcAcc.id }, data: { subType: "CURRENT_ASSET" } })
      log.push(`✔ PDC Received reclassified → CURRENT_ASSET (so it won't appear as clearing target)`)
    }

    // 4. Backfill clientName on invoices where it's null but relation chain exists
    const nullNameInvoices = await prisma.invoice.findMany({
      where: { clientName: null },
      include: {
        jobOrder: {
          include: { quotation: { include: { enquiry: { include: { client: true } } } } }
        },
        quotation: { include: { enquiry: { include: { client: true } } } },
        deliveryOrder: {
          include: {
            jobOrder: { include: { quotation: { include: { enquiry: { include: { client: true } } } } } }
          }
        }
      }
    })
    let fixedInvoices = 0
    for (const inv of nullNameInvoices) {
      const name =
        inv.jobOrder?.quotation?.enquiry?.client?.name ||
        inv.quotation?.enquiry?.client?.name ||
        inv.deliveryOrder?.jobOrder?.quotation?.enquiry?.client?.name
      if (name) {
        await prisma.invoice.update({ where: { id: inv.id }, data: { clientName: name } })
        fixedInvoices++
        log.push(`  → ${inv.invoiceNumber} clientName = "${name}"`)
      }
    }
    log.push(`✔ Backfilled clientName on ${fixedInvoices} invoice(s)`)

    // 5. Ensure Rockany Plus client exists
    const rockany = await prisma.client.findFirst({ where: { name: { contains: "Rockany", mode: "insensitive" } } })
    if (!rockany) {
      await prisma.client.create({
        data: {
          name: "Rockany Plus", email: "info@rockanyplus.ae",
          phone: "+971 4 000 0000", country: "United Arab Emirates",
          clientCode: "ROC-001", address: "Dubai, UAE", category: "Corporate"
        }
      })
      log.push(`✔ Created client: Rockany Plus`)
    } else {
      log.push(`ℹ Rockany Plus already exists`)
    }

    // 6. Summary counts
    const clientCount   = await prisma.client.count()
    const supplierCount = await prisma.supplier.count({ where: { status: "ACTIVE" } })
    const bankAccounts  = await prisma.ledgerAccount.findMany({ where: { subType: "BANK" }, select: { accountNumber: true, name: true } })
    log.push(`\n📋 Clients: ${clientCount}`)
    log.push(`🏭 Active Suppliers: ${supplierCount}`)
    log.push(`🏦 BANK accounts: ${bankAccounts.map(a => `${a.accountNumber} ${a.name}`).join(", ")}`)

    return NextResponse.json({ ok: true, log }, { status: 200 })
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    return NextResponse.json({ ok: false, error: msg, log }, { status: 500 })
  }
}
