const Module = require('module');
const originalRequire = Module.prototype.require;
Module.prototype.require = function (id) {
  if (id === 'next/cache') {
    return { revalidatePath: () => {} };
  }
  if (id === 'next/navigation') {
    return { redirect: () => {}, notFound: () => {} };
  }
  return originalRequire.apply(this, arguments);
};

require('dotenv/config');
const { prisma } = require('../src/lib/prisma');
const { 
  createLedgerAccount, 
  reverseJournalEntry, 
  deleteJournalEntry, 
  generateVendorBillJournalEntry,
  createJournalEntry
} = require('../src/app/actions/accounting');
const { createManualInvoice } = require('../src/app/actions/invoice');
const { recordPaymentReceipt } = require('../src/app/actions/payments');
const { recordVendorPayment } = require('../src/app/actions/vendor');
const { 
  getTrialBalance, 
  getProfitAndLoss, 
  getVatReturn, 
  getArAgingReport 
} = require('../src/app/actions/reports');

const fs = require('fs');
const path = require('path');

function restoreTsConfig() {
  try {
    const tsconfigPath = path.resolve(process.cwd(), 'tsconfig.json');
    if (fs.existsSync(tsconfigPath)) {
      const parsed = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      if (parsed.compilerOptions && parsed.compilerOptions.paths) {
        if (parsed.compilerOptions.paths['next/cache'] || parsed.compilerOptions.paths['next/navigation']) {
          delete parsed.compilerOptions.paths['next/cache'];
          delete parsed.compilerOptions.paths['next/navigation'];
          fs.writeFileSync(tsconfigPath, JSON.stringify(parsed, null, 2), 'utf8');
          console.log("Restored tsconfig.json to original state.");
        }
      }
    }
  } catch (e) {
    console.error("Failed to restore tsconfig.json:", e);
  }
}

process.on('exit', restoreTsConfig);
process.on('SIGINT', () => { restoreTsConfig(); process.exit(1); });
process.on('uncaughtException', (err) => { console.error(err); restoreTsConfig(); process.exit(1); });

async function main() {
  console.log("=== STARTING NOVO CINEMAS FLOW VERIFICATION ===");

  // ==========================================
  // Phase 0: Setup and Entity Sync
  // ==========================================
  console.log("\n--- Phase 0: Setup and Entity Sync ---");
  try {
    // 0.1 Cleanup
    console.log("Cleaning up existing 'AUTOTEST' data...");
    
    // Find all invoice IDs and numbers linked to AUTOTEST clients
    const autotestInvoices = await prisma.invoice.findMany({
      where: {
        OR: [
          { clientName: { startsWith: "AUTOTEST" } },
          { invoiceNumber: { startsWith: "AUTOTEST" } }
        ]
      },
      select: { id: true, invoiceNumber: true }
    });
    const invoiceIds = autotestInvoices.map(i => i.id);
    const invoiceNumbers = autotestInvoices.map(i => i.invoiceNumber).filter(Boolean) as string[];

    // Find all vendor bill IDs and numbers linked to AUTOTEST suppliers
    const autotestBills = await prisma.vendorBill.findMany({
      where: {
        OR: [
          { vendorName: { startsWith: "AUTOTEST" } },
          { billNumber: { startsWith: "AUTOTEST" } }
        ]
      },
      select: { id: true, billNumber: true }
    });
    const billIds = autotestBills.map(b => b.id);
    const billNumbers = autotestBills.map(b => b.billNumber).filter(Boolean) as string[];

    // Delete customer transactions related to autotest client
    await prisma.customerTransaction.deleteMany({
      where: {
        OR: [
          { client: { name: { startsWith: "AUTOTEST" } } },
          { invoiceId: { in: invoiceIds } }
        ]
      }
    });

    // Delete payment receipts related to autotest invoices
    await prisma.paymentReceipt.deleteMany({
      where: {
        OR: [
          { invoice: { clientName: { startsWith: "AUTOTEST" } } },
          { invoiceId: { in: invoiceIds } }
        ]
      }
    });

    // Delete vendor payments related to autotest bills
    await prisma.vendorPayment.deleteMany({
      where: {
        OR: [
          { bill: { vendorName: { startsWith: "AUTOTEST" } } },
          { billId: { in: billIds } }
        ]
      }
    });

    // Delete journal lines linked to autotest accounts, descriptions, or specific invoices/bills
    await prisma.journalLine.deleteMany({
      where: {
        OR: [
          { account: { name: { startsWith: "AUTOTEST" } } },
          { description: { contains: "AUTOTEST" } },
          { invoiceId: { in: invoiceIds } },
          { billId: { in: billIds } },
          { journalEntry: { description: { contains: "AUTOTEST" } } },
          { journalEntry: { reference: { contains: "AUTOTEST" } } },
          { journalEntry: { reference: { startsWith: "JSF-TINV-" } } },
          { journalEntry: { reference: { startsWith: "JSF-BILL-" } } },
          { journalEntry: { reference: { in: [...invoiceNumbers, ...billNumbers] } } }
        ]
      }
    });

    // Delete journal entries containing autotest descriptors or linked to specific invoices/bills
    await prisma.journalEntry.deleteMany({
      where: {
        OR: [
          { description: { contains: "AUTOTEST" } },
          { reference: { contains: "AUTOTEST" } },
          { reference: { startsWith: "REV-" } },
          { reference: { startsWith: "JSF-TINV-" } },
          { reference: { startsWith: "JSF-BILL-" } },
          { reference: { in: [...invoiceNumbers, ...billNumbers] } },
          { sourceType: { in: ["INVOICE", "BILL", "PAYMENT"] }, sourceId: { in: [...invoiceIds, ...billIds] } }
        ]
      }
    });

    // Delete invoice items
    await prisma.invoiceItem.deleteMany({
      where: {
        invoice: {
          OR: [
            { clientName: { startsWith: "AUTOTEST" } },
            { invoiceNumber: { startsWith: "AUTOTEST" } }
          ]
        }
      }
    });

    // Delete invoices
    await prisma.invoice.deleteMany({
      where: {
        OR: [
          { clientName: { startsWith: "AUTOTEST" } },
          { invoiceNumber: { startsWith: "AUTOTEST" } }
        ]
      }
    });

    // Delete vendor bill items
    await prisma.vendorBillItem.deleteMany({
      where: {
        bill: {
          OR: [
            { vendorName: { startsWith: "AUTOTEST" } },
            { billNumber: { startsWith: "AUTOTEST" } }
          ]
        }
      }
    });

    // Delete vendor bills
    await prisma.vendorBill.deleteMany({
      where: {
        OR: [
          { vendorName: { startsWith: "AUTOTEST" } },
          { billNumber: { startsWith: "AUTOTEST" } }
        ]
      }
    });

    // Delete job order items
    await prisma.jobOrderItem.deleteMany({
      where: {
        jobOrder: { jobOrderNumber: { startsWith: "AUTOTEST" } }
      }
    });

    // Delete job orders
    await prisma.jobOrder.deleteMany({
      where: {
        jobOrderNumber: { startsWith: "AUTOTEST" }
      }
    });

    // Delete quotation items
    await prisma.quotationItem.deleteMany({
      where: {
        quotation: { quotationNumber: { startsWith: "AUTOTEST" } }
      }
    });

    // Delete quotations
    await prisma.quotation.deleteMany({
      where: {
        quotationNumber: { startsWith: "AUTOTEST" }
      }
    });

    // Delete enquiries
    await prisma.enquiry.deleteMany({
      where: {
        enquiryNumber: { startsWith: "AUTOTEST" }
      }
    });

    // Delete item masters
    await prisma.itemMaster.deleteMany({
      where: { itemCode: { startsWith: "AUTOTEST" } }
    });

    // Delete supplier audits
    await prisma.supplierAudit.deleteMany({
      where: { supplier: { name: { startsWith: "AUTOTEST" } } }
    });

    // Delete suppliers
    await prisma.supplier.deleteMany({
      where: { name: { startsWith: "AUTOTEST" } }
    });

    // Delete clients
    await prisma.client.deleteMany({
      where: { name: { startsWith: "AUTOTEST" } }
    });

    // Delete ledger accounts (child first then parent)
    await prisma.ledgerAccount.deleteMany({
      where: { name: { startsWith: "AUTOTEST" }, parentId: { not: null } }
    });
    await prisma.ledgerAccount.deleteMany({
      where: { name: { startsWith: "AUTOTEST" } }
    });
    console.log("Cleanup finished.");

    // 0.2 Resolve parent accounts for 1205 (Debtors) and 2205 (Creditors)
    const parent1205 = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: "1205" }
    });
    const parent2205 = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: "2205" }
    });
    if (!parent1205 || !parent2205) {
      throw new Error("Could not find parent ledger accounts for 1205 (Debtors) or 2205 (Creditors)");
    }
    console.log(`Resolved parents: 1205 ID = ${parent1205.id}, 2205 ID = ${parent2205.id}`);

    // 0.3 Call createLedgerAccount for Client and Vendor named "AUTOTEST-NOVO-CINEMAS"
    const clientResult = await createLedgerAccount({
      name: "AUTOTEST-NOVO-CINEMAS",
      type: "ASSET",
      parentId: parent1205.id,
      isActive: true
    });
    if (!clientResult.success || !clientResult.account) {
      throw new Error(`Failed to create Client ledger account: ${clientResult.error}`);
    }
    const clientAccount = clientResult.account;
    console.log(`Created Client Ledger Account: ${clientAccount.accountNumber} (${clientAccount.id})`);

    const vendorResult = await createLedgerAccount({
      name: "AUTOTEST-NOVO-CINEMAS",
      type: "LIABILITY",
      parentId: parent2205.id,
      isActive: true
    });
    if (!vendorResult.success || !vendorResult.account) {
      throw new Error(`Failed to create Vendor ledger account: ${vendorResult.error}`);
    }
    const vendorAccount = vendorResult.account;
    console.log(`Created Vendor Ledger Account: ${vendorAccount.accountNumber} (${vendorAccount.id})`);

    // Fetch and update the automatically synchronized Client and Supplier records to set TRN to "1234567890"
    const client = await prisma.client.findFirst({
      where: { name: "AUTOTEST-NOVO-CINEMAS" }
    });
    if (!client) throw new Error("Client record was not auto-created by LedgerAccount sync.");
    await prisma.client.update({
      where: { id: client.id },
      data: { trn: "1234567890" }
    });
    console.log(`Updated Client TRN: 1234567890`);

    const supplier = await prisma.supplier.findFirst({
      where: { name: "AUTOTEST-NOVO-CINEMAS" }
    });
    if (!supplier) throw new Error("Supplier record was not auto-created by LedgerAccount sync.");
    await prisma.supplier.update({
      where: { id: supplier.id },
      data: { trn: "1234567890" }
    });
    console.log(`Updated Supplier TRN: 1234567890`);

    // 0.4 Check Client/Vendor model structure in schema for explicit foreign key links
    // Check local schema.prisma contents for any direct relation
    const schemaFileContent = require('fs').readFileSync('prisma/schema.prisma', 'utf8');
    const clientBlock = schemaFileContent.match(/model Client {[\s\S]*?}/);
    const supplierBlock = schemaFileContent.match(/model Supplier {[\s\S]*?}/);
    
    let isLinked = false;
    if (clientBlock && clientBlock[0].includes("Supplier")) isLinked = true;
    if (supplierBlock && supplierBlock[0].includes("Client")) isLinked = true;
    
    console.log(`Schema check - Explicit link between Client and Supplier in schema: ${isLinked}`);
    console.log("Phase 0 Result: PASS");
  } catch (err: any) {
    console.error("Phase 0 Result: FAIL -", err.message);
    process.exit(1);
  }

  // Retrieve fresh references to client & supplier
  const client = await prisma.client.findFirstOrThrow({ where: { name: "AUTOTEST-NOVO-CINEMAS" } });
  const supplier = await prisma.supplier.findFirstOrThrow({ where: { name: "AUTOTEST-NOVO-CINEMAS" } });
  const clientAccount = await prisma.ledgerAccount.findFirstOrThrow({ where: { name: "AUTOTEST-NOVO-CINEMAS", accountNumber: { startsWith: "1205" } } });
  const vendorAccount = await prisma.ledgerAccount.findFirstOrThrow({ where: { name: "AUTOTEST-NOVO-CINEMAS", accountNumber: { startsWith: "2205" } } });

  // ==========================================
  // Phase 1: Sales Invoice & Vendor Bill Auto-Journals
  // ==========================================
  console.log("\n--- Phase 1: Sales Invoice & Vendor Bill Auto-Journals ---");
  let invoice: any;
  let vendorBill: any;
  let invoiceJournal: any;
  let billJournal: any;

  try {
    // 1.1 Create pipeline records
    const enquiry = await prisma.enquiry.create({
      data: {
        clientId: client.id,
        enquiryNumber: "AUTOTEST-NOVO-ENQ-01",
        status: "APPROVED"
      }
    });

    const quotation = await prisma.quotation.create({
      data: {
        enquiryId: enquiry.id,
        quotationNumber: "AUTOTEST-NOVO-QT-01",
        status: "APPROVED",
        clientResponse: "APPROVED",
        finalStatus: "APPROVED"
      }
    });

    const jobOrder = await prisma.jobOrder.create({
      data: {
        jobOrderNumber: "AUTOTEST-NOVO-JO-01",
        clientId: client.id,
        quotationId: quotation.id,
        status: "IN_PROGRESS",
        totalPrice: 20000,
        totalCost: 12000
      }
    });

    const itemMaster = await prisma.itemMaster.create({
      data: {
        itemCode: "AUTOTEST-NOVO-ITEM-01",
        totalCost: 600,
        sellingPrice: 1000,
        description: "Novo Cinemas Item Description"
      }
    });

    const jobOrderItem = await prisma.jobOrderItem.create({
      data: {
        jobOrderId: jobOrder.id,
        itemMasterId: itemMaster.id,
        quantity: 20,
        unitPrice: 1000,
        totalPrice: 20000
      }
    });

    // 1.2 Call createManualInvoice with status ISSUED
    invoice = await createManualInvoice({
      jobOrderId: jobOrder.id,
      amount: 21000, // subtotal 20000 + VAT 1000
      vatAmount: 1000,
      status: "ISSUED",
      dueDate: new Date(),
      clientName: client.name,
      clientTrn: client.trn || undefined,
      items: [
        {
          jobOrderItemId: jobOrderItem.id,
          description: "Novo Cinemas Item",
          unit: "PCS",
          unitPrice: 1000,
          quantity: 20,
          total: 20000
        }
      ]
    });
    console.log(`Created Invoice ID: ${invoice.id}, Number: ${invoice.invoiceNumber}`);
    const debugInv = await prisma.invoice.findUnique({
      where: { id: invoice.id },
      include: {
        quotation: { include: { enquiry: true } },
        jobOrder: { include: { quotation: { include: { enquiry: true } } } }
      }
    });
    console.log(`[CLIENT RESOLUTION DEBUG]`);
    console.log(`  - client.id (current run): ${client.id}`);
    console.log(`  - invoice.quotation?.enquiry?.clientId: ${debugInv?.quotation?.enquiry?.clientId}`);
    console.log(`  - invoice.jobOrder?.quotation?.enquiry?.clientId: ${debugInv?.jobOrder?.quotation?.enquiry?.clientId}`);
    console.log(`  - invoice.jobOrder?.clientId: ${debugInv?.jobOrder?.clientId}`);

    // 1.3 Verify the 5-line journal entry: DR AR 21000, CR Sales 20000, CR VAT 1000, DR COGS 12000, CR Inventory 12000
    invoiceJournal = await prisma.journalEntry.findFirst({
      where: { reference: invoice.invoiceNumber },
      include: { lines: { include: { account: true } } }
    });
    if (!invoiceJournal) throw new Error("Invoice Journal Entry was not generated automatically.");
    
    console.log(`Invoice Journal Number: ${invoiceJournal.journalNumber}, Reference: ${invoiceJournal.reference}`);
    for (const l of invoiceJournal.lines) {
      console.log(`  [LINE DEBUG] Account: ${l.account.accountNumber}, contactId: ${l.contactId}, debit: ${l.debit}, credit: ${l.credit}`);
    }
    if (invoiceJournal.lines.length !== 5) {
      throw new Error(`Expected exactly 5 journal lines for invoice auto-journal, got ${invoiceJournal.lines.length}`);
    }

    let hasAR = false, hasSales = false, hasVAT = false, hasCOGS = false, hasInv = false;
    let totalDebits = 0;
    let totalCredits = 0;

    for (const line of invoiceJournal.lines) {
      totalDebits += line.debit;
      totalCredits += line.credit;
      const accNum = line.account.accountNumber;
      
      if (accNum.startsWith("1205")) {
        if (line.debit === 21000 && line.credit === 0) hasAR = true;
      } else if (accNum.startsWith("4101")) {
        if (line.debit === 0 && line.credit === 20000) hasSales = true;
      } else if (accNum === "29090001") {
        if (line.debit === 0 && line.credit === 1000) hasVAT = true;
      } else if (accNum.startsWith("5101")) {
        if (line.debit === 12000 && line.credit === 0) hasCOGS = true;
      } else if (accNum.startsWith("1250")) {
        if (line.debit === 0 && line.credit === 12000) hasInv = true;
      }
    }

    console.log(`- DR AR (1205) 21000: ${hasAR}`);
    console.log(`- CR Sales (4101) 20000: ${hasSales}`);
    console.log(`- CR VAT (2909) 1000: ${hasVAT}`);
    console.log(`- DR COGS (5101) 12000: ${hasCOGS}`);
    console.log(`- CR Inventory (1250) 12000: ${hasInv}`);
    console.log(`- Balances (DR ${totalDebits} == CR ${totalCredits}): ${totalDebits === totalCredits}`);

    if (!hasAR || !hasSales || !hasVAT || !hasCOGS || !hasInv || totalDebits !== totalCredits) {
      throw new Error("Invoice Journal Entry lines do not match specifications or do not balance.");
    }

    // 1.4 Create Vendor Bill directly via prisma.vendorBill.create
    vendorBill = await prisma.vendorBill.create({
      data: {
        billNumber: "AUTOTEST-BILL-NOVO-01",
        vendorName: supplier.name,
        supplierId: supplier.id,
        amount: 6300,
        vatAmount: 300,
        status: "OPEN"
      }
    });
    console.log(`Created Vendor Bill ID: ${vendorBill.id}, Number: ${vendorBill.billNumber}`);

    // Call generateVendorBillJournalEntry
    const genResult = await generateVendorBillJournalEntry(vendorBill.id);
    if (!genResult) throw new Error("generateVendorBillJournalEntry returned null");
    
    // Fetch generated bill journal
    billJournal = await prisma.journalEntry.findUnique({
      where: { id: genResult.id },
      include: { lines: { include: { account: true } } }
    });
    if (!billJournal) throw new Error("Vendor Bill Journal Entry not found in DB.");

    // 1.5 Verify the 3-line journal entry: DR Inventory 6000, DR VAT Input placeholder (1203) 300, CR AP 6300
    if (billJournal.lines.length !== 3) {
      throw new Error(`Expected exactly 3 journal lines for bill auto-journal, got ${billJournal.lines.length}`);
    }

    let hasBillInv = false, hasBillVAT = false, hasBillAP = false;
    let billTotalDebits = 0;
    let billTotalCredits = 0;

    for (const line of billJournal.lines) {
      billTotalDebits += line.debit;
      billTotalCredits += line.credit;
      const accNum = line.account.accountNumber;

      if (accNum.startsWith("1250")) {
        if (line.debit === 6000 && line.credit === 0) hasBillInv = true;
      } else if (accNum.startsWith("1203")) {
        if (line.debit === 300 && line.credit === 0) hasBillVAT = true;
      } else if (accNum.startsWith("2205")) {
        if (line.debit === 0 && line.credit === 6300) hasBillAP = true;
      }
    }

    console.log(`- DR Inventory (1250) 6000: ${hasBillInv}`);
    console.log(`- DR VAT Input (1203) 300: ${hasBillVAT}`);
    console.log(`- CR AP (2205) 6300: ${hasBillAP}`);
    console.log(`- Balances (DR ${billTotalDebits} == CR ${billTotalCredits}): ${billTotalDebits === billTotalCredits}`);

    if (!hasBillInv || !hasBillVAT || !hasBillAP || billTotalDebits !== billTotalCredits) {
      throw new Error("Vendor Bill Journal Entry lines do not match specifications or do not balance.");
    }

    console.log("Phase 1 Result: PASS");
  } catch (err: any) {
    console.error("Phase 1 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 2: Partial & Full Payments
  // ==========================================
  console.log("\n--- Phase 2: Partial & Full Payments ---");
  try {
    // Resolve Bank account
    const bankAccount = await prisma.ledgerAccount.findFirst({
      where: { accountNumber: { startsWith: "1202" }, isActive: true }
    });
    if (!bankAccount) throw new Error("No active bank account starting with 1202 found in CoA.");

    // 2.1 Customer Partial Payment of 15000
    console.log(`Recording Customer Partial Payment of 15000 from ${bankAccount.name}...`);
    const receipt = await recordPaymentReceipt({
      invoiceId: invoice.id,
      amount: 15000,
      date: new Date(),
      accountId: bankAccount.id,
      paymentMode: "BANK_TRANSFER",
      reference: "AUTOTEST-RCPT-01"
    });
    console.log(`Recorded receipt ID: ${receipt.id}, Number: ${receipt.receiptNumber}`);

    // Verify invoice status and amount paid
    const dbInvoice = await prisma.invoice.findUniqueOrThrow({ where: { id: invoice.id } });
    const arOpenBalance = dbInvoice.amount - dbInvoice.amountPaid;
    console.log(`Invoice status: ${dbInvoice.status}, Amount Paid: ${dbInvoice.amountPaid}, Open Balance: ${arOpenBalance}`);
    if (dbInvoice.status !== "PARTIAL") {
      throw new Error(`Expected invoice status to be 'PARTIAL', got '${dbInvoice.status}'`);
    }
    if (Math.abs(arOpenBalance - 6000) > 0.01) {
      throw new Error(`Expected AR open balance to be 6000, got ${arOpenBalance}`);
    }

    // 2.2 Vendor Full Payment of 6300
    console.log(`Recording Vendor Full Payment of 6300 to ${bankAccount.name}...`);
    const paymentResult = await recordVendorPayment({
      billId: vendorBill.id,
      amount: 6300,
      date: new Date(),
      accountId: bankAccount.id,
      paymentMode: "BANK_TRANSFER",
      reference: "AUTOTEST-VPAY-01"
    });
    if (!paymentResult.success || !paymentResult.payment) {
      throw new Error(`Failed to record vendor payment: ${JSON.stringify(paymentResult)}`);
    }
    const payment = paymentResult.payment;
    console.log(`Recorded payment ID: ${payment.id}, Number: ${payment.paymentNumber}`);

    // Verify vendor bill status and amount paid
    const dbBill = await prisma.vendorBill.findUniqueOrThrow({ where: { id: vendorBill.id } });
    const apOpenBalance = dbBill.amount - dbBill.amountPaid;
    console.log(`Vendor Bill status: ${dbBill.status}, Amount Paid: ${dbBill.amountPaid}, Open Balance: ${apOpenBalance}`);
    if (dbBill.status !== "PAID") {
      throw new Error(`Expected bill status to be 'PAID', got '${dbBill.status}'`);
    }
    if (Math.abs(apOpenBalance) > 0.01) {
      throw new Error(`Expected AP open balance to be 0, got ${apOpenBalance}`);
    }

    console.log("Phase 2 Result: PASS");
  } catch (err: any) {
    console.error("Phase 2 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 3 & 4: Manual Entries
  // ==========================================
  console.log("\n--- Phase 3 & 4: Manual Entries ---");
  let writeOffJournal: any;
  let creditNoteJournal: any;
  let correctionJournal: any;

  try {
    // 3.1 Create Bad Debt expense account "52010001"
    const bdAccResult = await createLedgerAccount({
      accountNumber: "52010001",
      name: "AUTOTEST-NOVO-BAD-DEBT",
      type: "EXPENSE",
      isActive: true
    });
    if (!bdAccResult.success || !bdAccResult.account) {
      throw new Error(`Failed to create Bad Debt account: ${bdAccResult.error}`);
    }
    const badDebtAccount = bdAccResult.account;
    console.log(`Created Bad Debt Account: ${badDebtAccount.accountNumber}`);

    // 3.2 Post a manual write-off: DR Bad Debt 500 / CR AR 500 (with contactId and invoiceId)
    const writeOffRes = await createJournalEntry({
      date: new Date(),
      description: "AUTOTEST-NOVO Write-off Bad Debt",
      reference: "AUTOTEST-NOVO-JE-WD01",
      lines: [
        {
          accountId: badDebtAccount.id,
          debit: 500,
          credit: 0,
          description: "Write-off bad debt expense"
        },
        {
          accountId: clientAccount.id,
          debit: 0,
          credit: 500,
          description: "AR Write-off",
          contactId: client.id,
          invoiceId: invoice.id
        }
      ]
    });
    if (!writeOffRes.success || !writeOffRes.entry) {
      throw new Error(`Failed to post manual write-off: ${writeOffRes.error}`);
    }
    writeOffJournal = writeOffRes.entry;
    console.log(`Posted Write-off Journal ID: ${writeOffJournal.id}`);

    // Verify AR balance is reduced to 5500
    // Query client AR account ledger lines
    const allLinesForContact = await prisma.journalLine.findMany({
      where: { contactId: client.id },
      include: { account: true, journalEntry: true }
    });
    console.log(`DEBUG: Found ${allLinesForContact.length} total lines for contactId ${client.id}:`);
    for (const l of allLinesForContact) {
      console.log(`  - Account: ${l.account.accountNumber}, debit: ${l.debit}, credit: ${l.credit}, entry status: ${l.journalEntry.status}, entry ref: ${l.journalEntry.reference}`);
    }

    const arLines = await prisma.journalLine.findMany({
      where: {
        OR: [
          {
            contactId: client.id,
            account: {
              OR: [
                { accountNumber: { startsWith: "1205" } },
                { accountNumber: { startsWith: "1200" } }
              ]
            }
          },
          {
            accountId: clientAccount.id
          }
        ],
        journalEntry: { status: "POSTED" }
      }
    });
    const netArBalance = arLines.reduce((sum, l) => sum + (l.debit - l.credit), 0);
    console.log(`Net AR Balance for client ${client.name}: ${netArBalance}`);
    if (Math.abs(netArBalance - 5500) > 0.01) {
      throw new Error(`Expected AR balance 5500, got ${netArBalance}`);
    }

    // 3.3 Create a Purchase Returns account "51010002"
    const prAccResult = await createLedgerAccount({
      accountNumber: "51010002",
      name: "AUTOTEST-NOVO-PURCHASE-RETURNS",
      type: "EXPENSE",
      isActive: true
    });
    if (!prAccResult.success || !prAccResult.account) {
      throw new Error(`Failed to create Purchase Returns account: ${prAccResult.error}`);
    }
    const purchaseReturnsAccount = prAccResult.account;
    console.log(`Created Purchase Returns Account: ${purchaseReturnsAccount.accountNumber}`);

    // 3.4 Post manual credit note: DR AP 200 (with contactId & billId) / CR Purchase Returns 200
    const creditNoteRes = await createJournalEntry({
      date: new Date(),
      description: "AUTOTEST-NOVO Credit Note",
      reference: "AUTOTEST-NOVO-JE-CN01",
      lines: [
        {
          accountId: vendorAccount.id,
          debit: 200,
          credit: 0,
          description: "AP Credit Note debit",
          contactId: supplier.id,
          billId: vendorBill.id
        },
        {
          accountId: purchaseReturnsAccount.id,
          debit: 0,
          credit: 200,
          description: "CR Purchase returns"
        }
      ]
    });
    if (!creditNoteRes.success || !creditNoteRes.entry) {
      throw new Error(`Failed to post manual credit note: ${creditNoteRes.error}`);
    }
    creditNoteJournal = creditNoteRes.entry;
    console.log(`Posted Credit Note Journal ID: ${creditNoteJournal.id}`);

    // Verify AP balance is reduced to -200 (normal Credit balance: Credit - Debit)
    const allLinesForSupplier = await prisma.journalLine.findMany({
      where: { contactId: supplier.id },
      include: { account: true, journalEntry: true }
    });
    console.log(`DEBUG: Found ${allLinesForSupplier.length} total lines for supplierId ${supplier.id}:`);
    for (const l of allLinesForSupplier) {
      console.log(`  - Account: ${l.account.accountNumber}, debit: ${l.debit}, credit: ${l.credit}, entry status: ${l.journalEntry.status}, entry ref: ${l.journalEntry.reference}`);
    }

    const apLines = await prisma.journalLine.findMany({
      where: {
        OR: [
          {
            contactId: supplier.id,
            account: {
              OR: [
                { accountNumber: { startsWith: "2205" } },
                { accountNumber: { startsWith: "2200" } },
                { accountNumber: { startsWith: "2100" } }
              ]
            }
          },
          {
            accountId: vendorAccount.id
          }
        ],
        journalEntry: { status: "POSTED" }
      }
    });
    const netApBalance = apLines.reduce((sum, l) => sum + (l.credit - l.debit), 0);
    console.log(`Net AP Balance for supplier ${supplier.name}: ${netApBalance}`);
    if (Math.abs(netApBalance - (-200)) > 0.01) {
      throw new Error(`Expected AP balance -200, got ${netApBalance}`);
    }

    // 3.5 Post manual correction referencing the auto-invoice (DR Sales 100 / CR VAT Output 100)
    const salesAcc = await prisma.ledgerAccount.findFirstOrThrow({
      where: { accountNumber: { startsWith: "4101" }, isActive: true }
    });
    const vatAcc = await prisma.ledgerAccount.findUniqueOrThrow({
      where: { accountNumber: "29090001" }
    });

    const correctionRes = await createJournalEntry({
      date: new Date(),
      description: "AUTOTEST-NOVO Manual Correction",
      reference: "AUTOTEST-NOVO-JE-CORR",
      lines: [
        {
          accountId: salesAcc.id,
          debit: 100,
          credit: 0,
          description: "DR Sales correction",
          invoiceId: invoice.id
        },
        {
          accountId: vatAcc.id,
          debit: 0,
          credit: 100,
          description: "CR VAT Output correction",
          invoiceId: invoice.id
        }
      ]
    });
    if (!correctionRes.success || !correctionRes.entry) {
      throw new Error(`Failed to post manual correction: ${correctionRes.error}`);
    }
    correctionJournal = correctionRes.entry;
    console.log(`Posted Correction Journal ID: ${correctionJournal.id}`);

    // 3.6 Query and print whether the manual write-off auto-surfaced in CustomerTransaction
    const writeOffTx = await prisma.customerTransaction.findFirst({
      where: {
        clientId: client.id,
        type: "JOURNAL",
        journalEntryId: writeOffJournal.id
      }
    });
    console.log(`Write-off in CustomerTransaction: ${writeOffTx ? "Found" : "NOT Found"}`);
    if (!writeOffTx) {
      throw new Error("Manual write-off failed to auto-surface in CustomerTransaction.");
    }
    console.log(`  Details -> Date: ${writeOffTx.date}, Ref: ${writeOffTx.reference}, Description: ${writeOffTx.description}, Amount: ${writeOffTx.amount}`);

    console.log("Phase 3 & 4 Result: PASS");
  } catch (err: any) {
    console.error("Phase 3 & 4 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 5: Net Position
  // ==========================================
  console.log("\n--- Phase 5: Net Position ---");
  try {
    // 5.1 Verify AR balance (5500) and AP balance (-200) are reported independently and not netted
    const arLines = await prisma.journalLine.findMany({
      where: {
        OR: [
          {
            contactId: client.id,
            account: {
              OR: [
                { accountNumber: { startsWith: "1205" } },
                { accountNumber: { startsWith: "1200" } }
              ]
            }
          },
          {
            accountId: clientAccount.id
          }
        ],
        journalEntry: { status: "POSTED" }
      }
    });
    const netAr = arLines.reduce((sum, l) => sum + (l.debit - l.credit), 0);

    const apLines = await prisma.journalLine.findMany({
      where: {
        OR: [
          {
            contactId: supplier.id,
            account: {
              OR: [
                { accountNumber: { startsWith: "2205" } },
                { accountNumber: { startsWith: "2200" } },
                { accountNumber: { startsWith: "2100" } }
              ]
            }
          },
          {
            accountId: vendorAccount.id
          }
        ],
        journalEntry: { status: "POSTED" }
      }
    });
    const netAp = apLines.reduce((sum, l) => sum + (l.credit - l.debit), 0);

    console.log(`AR Balance (Debtors subledger): ${netAr}`);
    console.log(`AP Balance (Creditors subledger): ${netAp}`);

    if (Math.abs(netAr - 5500) > 0.01 || Math.abs(netAp - (-200)) > 0.01) {
      throw new Error(`Expected independent balances to be AR=5500, AP=-200. Got AR=${netAr}, AP=${netAp}`);
    }

    // 5.2 Verify that getArAgingReport reports AR balance separately
    const aging = await getArAgingReport();
    const novoAging = aging.details.find(d => d.clientName === "AUTOTEST-NOVO-CINEMAS");
    if (!novoAging) {
      throw new Error("Client 'AUTOTEST-NOVO-CINEMAS' not found in AR Aging Report.");
    }
    console.log(`AR Aging Report Client Balance: ${novoAging.balance}, Bucket: ${novoAging.bucket}`);
    if (Math.abs(novoAging.balance - 5500) > 0.01) {
      throw new Error(`Expected client aging balance to be 5500, got ${novoAging.balance}`);
    }

    console.log("Phase 5 Result: PASS");
  } catch (err: any) {
    console.error("Phase 5 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 6: Reversals & Deletion Lock
  // ==========================================
  console.log("\n--- Phase 6: Reversals & Deletion Lock ---");
  try {
    // 6.1 Reverse the invoice journal, bill journal, and manual entries using reverseJournalEntry
    const journalsToReverse = [
      { name: "Invoice Auto-Journal", id: invoiceJournal.id },
      { name: "Vendor Bill Auto-Journal", id: billJournal.id },
      { name: "Write-off Manual JE", id: writeOffJournal.id },
      { name: "Credit Note Manual JE", id: creditNoteJournal.id },
      { name: "Correction Manual JE", id: correctionJournal.id }
    ];

    for (const item of journalsToReverse) {
      console.log(`Reversing: ${item.name} (${item.id})...`);
      const revRes = await reverseJournalEntry(item.id, new Date(), "AUTOTEST reversal");
      if (!revRes.success || !revRes.entry) {
        throw new Error(`Failed to reverse ${item.name}: ${revRes.error}`);
      }
      
      // Verify prefix "REV-" on reference
      console.log(`  Created reversal entry ID: ${revRes.entry.id}, Reference: ${revRes.entry.reference}`);
      if (!revRes.entry.reference?.startsWith("REV-")) {
        throw new Error(`Reversal reference '${revRes.entry.reference}' does not start with 'REV-'`);
      }

      // Verify original status is VOIDED
      const originalUpdated = await prisma.journalEntry.findUniqueOrThrow({ where: { id: item.id } });
      if (originalUpdated.status !== "VOIDED") {
        throw new Error(`Original journal status is not VOIDED, got ${originalUpdated.status}`);
      }
    }

    // 6.2 Try to delete one of the posted journals (the reversal journal is posted)
    const reversalJournal = await prisma.journalEntry.findFirstOrThrow({
      where: { reference: { startsWith: "REV-" }, status: "POSTED" }
    });
    console.log(`Attempting to delete posted reversal journal ${reversalJournal.id}...`);
    const delRes = await deleteJournalEntry(reversalJournal.id);
    if (delRes.success !== false) {
      throw new Error("deleteJournalEntry should have failed but succeeded!");
    }
    console.log(`  Caught expected deletion error: "${delRes.error}"`);
    if (!delRes.error.includes("Posted entries cannot be modified")) {
      throw new Error(`Expected error message to contain 'Posted entries cannot be modified', got '${delRes.error}'`);
    }

    console.log("Phase 6 Result: PASS");
  } catch (err: any) {
    console.error("Phase 6 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 7: Reports
  // ==========================================
  console.log("\n--- Phase 7: Reports ---");
  try {
    // 7.1 Trial Balance
    const tb = await getTrialBalance();
    console.log(`Trial Balance returned ${tb.length} accounts.`);
    
    // 7.2 Profit and Loss
    const pl = await getProfitAndLoss(
      new Date(new Date().getFullYear(), 0, 1),
      new Date(new Date().getFullYear(), 11, 31)
    );
    console.log(`Profit and Loss: netProfit = ${pl.netProfit}, totalIncome = ${pl.totalIncome}, totalExpense = ${pl.totalExpense}`);

    // 7.3 VAT Return
    const vat = await getVatReturn(
      new Date(new Date().getFullYear(), 0, 1),
      new Date(new Date().getFullYear(), 11, 31)
    );
    console.log(`VAT Return: outputVat = ${vat.outputVat}, inputVat = ${vat.inputVat}, netVatDue = ${vat.netVatDue}`);

    console.log("Phase 7 Result: PASS");
  } catch (err: any) {
    console.error("Phase 7 Result: FAIL -", err.message);
    process.exit(1);
  }

  // ==========================================
  // Phase 8: History & Chronology
  // ==========================================
  console.log("\n--- Phase 8: History & Chronology ---");
  try {
    // 8.1 Retrieve Client history using customer history page query logic
    const clientHistory = await prisma.client.findUniqueOrThrow({
      where: { id: client.id },
      include: {
        enquiries: {
          include: { quotations: { include: { quotationItems: true } } }
        },
        jobOrders: {
          include: { 
            items: { include: { itemMaster: true } },
            invoices: { include: { items: true } }
          }
        },
        customerTransactions: {
          include: { payment: true },
          orderBy: { date: 'desc' }
        }
      }
    });

    const clientPipeline: any[] = [];
    clientHistory.enquiries.forEach(enq => {
      clientPipeline.push({ date: enq.createdAt, type: "ENQUIRY", refNumber: enq.enquiryNumber });
    });
    clientHistory.enquiries.flatMap(enq => enq.quotations).forEach(q => {
      clientPipeline.push({ date: q.createdAt, type: "QUOTATION", refNumber: q.quotationNumber });
    });
    clientHistory.jobOrders.forEach(jo => {
      clientPipeline.push({ date: jo.startDate || new Date(), type: "JOB_ORDER", refNumber: jo.jobOrderNumber });
    });
    clientHistory.jobOrders.flatMap(jo => jo.invoices).forEach(inv => {
      clientPipeline.push({ date: inv.issuedAt, type: "INVOICE", refNumber: inv.invoiceNumber });
    });
    clientHistory.customerTransactions.forEach(ct => {
      if (ct.type === "INVOICE") return; // Skip to avoid duplicate between jobOrders.invoices and customerTransactions of type INVOICE
      clientPipeline.push({ date: ct.date, type: ct.type === "JOURNAL" ? "MANUAL_JOURNAL" : ct.type, refNumber: ct.reference });
    });

    // Sort descending
    clientPipeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    console.log(`Client Pipeline size: ${clientPipeline.length}`);

    // 8.2 Retrieve Vendor history using supplier history page query logic
    const supplierHistory = await prisma.supplier.findUniqueOrThrow({
      where: { id: supplier.id },
      include: {
        purchaseOrders: {
          include: { items: { include: { itemMaster: true } } },
          orderBy: { createdAt: 'desc' }
        },
        vendorBills: {
          include: { payments: true },
          orderBy: { date: 'desc' }
        },
        auditLogs: {
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    const manualJournalLines = await prisma.journalLine.findMany({
      where: {
        contactId: supplier.id,
        account: { accountNumber: { startsWith: "2205" } },
        journalEntry: { sourceType: "MANUAL", status: "POSTED" }
      },
      include: { journalEntry: true }
    });

    const supplierPipeline: any[] = [];
    supplierHistory.purchaseOrders.forEach(po => {
      supplierPipeline.push({ date: po.createdAt, type: "PO", refNumber: po.poNumber });
    });
    supplierHistory.vendorBills.forEach(bill => {
      supplierPipeline.push({ date: bill.date, type: "BILL", refNumber: bill.billNumber });
      bill.payments.forEach(pay => {
        supplierPipeline.push({ date: pay.date, type: "VPAY", refNumber: pay.paymentNumber });
      });
    });
    manualJournalLines.forEach(line => {
      supplierPipeline.push({ 
        date: line.journalEntry.date, 
        type: "MANUAL_JOURNAL", 
        refNumber: line.journalEntry.reference || `JE-${line.journalEntry.journalNumber}` 
      });
    });

    // Sort descending
    supplierPipeline.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    console.log(`Supplier Pipeline size: ${supplierPipeline.length}`);

    // 8.3 Verify chronology and zero cross-contamination
    // Check Client chronology
    for (let i = 0; i < clientPipeline.length - 1; i++) {
      if (new Date(clientPipeline[i].date).getTime() < new Date(clientPipeline[i+1].date).getTime()) {
        throw new Error("Client history pipeline is not ordered chronologically descending.");
      }
    }
    // Check Supplier chronology
    for (let i = 0; i < supplierPipeline.length - 1; i++) {
      if (new Date(supplierPipeline[i].date).getTime() < new Date(supplierPipeline[i+1].date).getTime()) {
        throw new Error("Supplier history pipeline is not ordered chronologically descending.");
      }
    }

    // Check cross-contamination
    const clientCrossContaminated = clientPipeline.some(item => 
      item.type === "PO" || item.type === "VPAY" || item.type === "BILL"
    );
    const supplierCrossContaminated = supplierPipeline.some(item => 
      ["ENQUIRY", "QUOTATION", "INVOICE", "PAYMENT"].includes(item.type)
    );

    console.log(`Client Pipeline types: ${Array.from(new Set(clientPipeline.map(i => i.type)))}`);
    console.log(`Supplier Pipeline types: ${Array.from(new Set(supplierPipeline.map(i => i.type)))}`);
    console.log(`Client Cross-Contaminated: ${clientCrossContaminated}`);
    console.log(`Supplier Cross-Contaminated: ${supplierCrossContaminated}`);

    if (clientCrossContaminated || supplierCrossContaminated) {
      throw new Error("Cross-contamination detected between Client and Supplier history pipelines.");
    }

    console.log("Phase 8 Result: PASS");
  } catch (err: any) {
    console.error("Phase 8 Result: FAIL -", err.message);
    process.exit(1);
  }

  console.log("\n=== ALL PHASES PASSED SUCCESSFULLY ===");
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    try {
      const fs = require('fs');
      const tsconfigPath = 'tsconfig.json';
      const parsed = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      if (parsed.compilerOptions && parsed.compilerOptions.paths) {
        delete parsed.compilerOptions.paths['next/cache'];
        delete parsed.compilerOptions.paths['next/navigation'];
        fs.writeFileSync(tsconfigPath, JSON.stringify(parsed, null, 2), 'utf8');
        console.log("Restored tsconfig.json to original state.");
      }
    } catch (e) {
      console.error("Failed to restore tsconfig.json:", e);
    }
  });
