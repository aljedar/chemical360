import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  const currentYear = new Date().getFullYear();

  // Fetch counts
  const enquiryCount = await prisma.enquiry.count();
  const quotationCount = await prisma.quotation.count();
  const invoiceCount = await prisma.invoice.count();
  const jobOrderCount = await prisma.jobOrder.count();
  const deliveryOrderCount = await prisma.deliveryOrder.count();
  const purchaseOrderCount = await prisma.purchaseOrder.count();
  const grnCount = await prisma.goodsReceiptNotice.count();
  const userCount = await prisma.user.count(); // For employee code
  const ledgerCount = await prisma.ledgerAccount.count();

  const configs = [
    { key: 'CLIENT_SHORTCODE_FALLBACK', label: 'Client/Supplier Fallback Code', prefix: '', includeYear: false, padLength: 3, currentValue: 100 },
    { key: 'LEDGER_CHILD_ACCOUNT', label: 'Ledger Child Account Suffix', prefix: '', includeYear: false, padLength: 4, currentValue: ledgerCount },
    { key: 'CUSTOMER_RECEIPT', label: 'Customer Receipt', prefix: 'RCPT-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: 100 },
    { key: 'CUSTOMER_PAYMENT', label: 'Customer Payment', prefix: 'PAY-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: 100 },
    { key: 'VENDOR_PAYMENT', label: 'Vendor Payment', prefix: 'VPAY-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: 100 },
    { key: 'CREDIT_NOTE', label: 'Credit Note', prefix: 'JSF-CN-', includeYear: true, yearFormat: 'YY', padLength: 4, currentValue: 100 },
    { key: 'ENQUIRY', label: 'Sales Enquiry', prefix: 'JSF/ENQ/', includeYear: false, padLength: 3, currentValue: enquiryCount },
    { key: 'QUOTATION', label: 'Quotation', prefix: 'JSF/QTN/', includeYear: true, yearFormat: 'YY', padLength: 3, currentValue: quotationCount },
    { key: 'PROFORMA_INVOICE', label: 'Proforma Invoice', prefix: 'JSF-PRO-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: invoiceCount },
    { key: 'TAX_INVOICE', label: 'Tax Invoice', prefix: 'JSF-TINV-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: invoiceCount },
    { key: 'JOB_ORDER', label: 'Job Order', prefix: 'JO/', includeYear: false, padLength: 3, currentValue: jobOrderCount },
    { key: 'MASTER_SHEET', label: 'Master Sheet', prefix: 'MSHT-', includeYear: false, padLength: 3, currentValue: 100 },
    { key: 'DELIVERY_ORDER', label: 'Delivery Order', prefix: 'DO/', includeYear: false, padLength: 3, currentValue: deliveryOrderCount },
    { key: 'PURCHASE_ORDER', label: 'Purchase Order', prefix: 'PO-', includeYear: false, padLength: 3, currentValue: purchaseOrderCount },
    { key: 'GRN', label: 'Goods Receipt Note', prefix: 'JSF/GRN/', includeYear: false, padLength: 2, currentValue: grnCount },
    { key: 'LEAVE_REQUEST', label: 'Leave Request', prefix: 'LR-', includeYear: true, yearFormat: 'YYYY', padLength: 4, currentValue: 100 },
    { key: 'EMPLOYEE_CODE', label: 'Employee Code', prefix: 'EMP-', includeYear: false, padLength: 4, currentValue: userCount },
  ];

  for (const conf of configs) {
    await prisma.sequenceConfig.upsert({
      where: { key: conf.key },
      update: {},
      create: {
        key: conf.key,
        label: conf.label,
        prefix: conf.prefix,
        includeYear: conf.includeYear,
        yearFormat: conf.yearFormat,
        padLength: conf.padLength,
        currentValue: conf.currentValue,
        resetPeriod: conf.includeYear ? 'YEARLY' : 'NEVER',
        lastResetYear: conf.includeYear ? currentYear : null,
      }
    });
    console.log(`Upserted ${conf.key}`);
  }
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
