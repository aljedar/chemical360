import ExcelJS from "exceljs";

export interface ExportOptions {
  fileName?: string;
  startDate?: string | Date;
  endDate?: string | Date;
  asOfDate?: string | Date;
  pageRange?: {
    enabled: boolean;
    startPage: number;
    endPage: number;
    pageSize: number;
  };
  mode?: "multi-tab" | "single-sheet";
}

/**
 * Utility to slice data based on page range
 */
export function sliceDataByPageRange<T>(data: T[], options?: ExportOptions): { slicedData: T[]; isSliced: boolean; startIdx: number; endIdx: number } {
  if (!options?.pageRange?.enabled || !options.pageRange.pageSize) {
    return { slicedData: data, isSliced: false, startIdx: 0, endIdx: data.length };
  }

  const { startPage, endPage, pageSize } = options.pageRange;
  const startIdx = Math.max(0, (startPage - 1) * pageSize);
  const endIdx = Math.min(data.length, endPage * pageSize);

  return {
    slicedData: data.slice(startIdx, endIdx),
    isSliced: true,
    startIdx,
    endIdx
  };
}

/**
 * Applies Corporate Header Banner to Tab 1 / Sheet 1
 */
function addCorporateHeader(
  sheet: ExcelJS.Worksheet,
  reportTitle: string,
  periodInfo: string
) {
  // Company Title Row
  sheet.mergeCells("A1:G1");
  const compCell = sheet.getCell("A1");
  compCell.value = "JEDAR STEEL FACTORY L.L.C";
  compCell.font = { name: "Calibri", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  compCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  compCell.alignment = { horizontal: "center", vertical: "middle" };

  // Subtitle / TRN Row
  sheet.mergeCells("A2:G2");
  const subCell = sheet.getCell("A2");
  subCell.value = "JSF ERP FINANCIAL SYSTEM · TRN: 100287463900003";
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FFE0F2F1" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13545A" } };
  subCell.alignment = { horizontal: "center", vertical: "middle" };

  // Report Name Row
  sheet.mergeCells("A3:G3");
  const titleCell = sheet.getCell("A3");
  titleCell.value = reportTitle.toUpperCase();
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF1D3534" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };

  // Date / Period Row
  sheet.mergeCells("A4:G4");
  const periodCell = sheet.getCell("A4");
  periodCell.value = periodInfo;
  periodCell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF555555" } };
  periodCell.alignment = { horizontal: "center", vertical: "middle" };

  sheet.getRow(1).height = 28;
  sheet.getRow(2).height = 18;
  sheet.getRow(3).height = 24;
  sheet.getRow(4).height = 18;
  sheet.addRow([]); // Blank spacer
}

/**
 * Downloads workbook as browser attachment
 */
async function triggerDownload(workbook: ExcelJS.Workbook, defaultFilename: string) {
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = defaultFilename.endsWith(".xlsx") ? defaultFilename : `${defaultFilename}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

/* ─────────────────────────────────────────────────────────────────────────
   1. TRIAL BALANCE EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportTrialBalanceExcel(
  balances: any[],
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const { slicedData, isSliced, startIdx, endIdx } = sliceDataByPageRange(balances, options);

  const asOfStr = options?.asOfDate
    ? `As of ${new Date(options.asOfDate).toLocaleDateString("en-GB")}`
    : `As of ${new Date().toLocaleDateString("en-GB")}`;
  const rangeInfoStr = isSliced
    ? `${asOfStr} (Exported Range: Records ${startIdx + 1} to ${endIdx} of ${balances.length})`
    : `${asOfStr} (Complete Statement — All ${balances.length} Accounts)`;

  // Tab 1: Summary Sheet
  const summarySheet = workbook.addWorksheet("Trial Balance Summary");
  addCorporateHeader(summarySheet, "Trial Balance Report", rangeInfoStr);

  const headers = ["Account Code", "Account Name", "Category / Type", "Parent Group", "Total Debit (AED)", "Total Credit (AED)", "Net Balance (AED)"];
  const headerRow = summarySheet.addRow(headers);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });
  headerRow.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(7).alignment = { vertical: "middle", horizontal: "right" };

  let totalDebit = 0;
  let totalCredit = 0;

  slicedData.forEach((acc) => {
    let displayDebit = 0;
    let displayCredit = 0;
    if (["ASSET", "EXPENSE"].includes(acc.type)) {
      if (acc.netBalance > 0) displayDebit = acc.netBalance;
      else displayCredit = Math.abs(acc.netBalance);
    } else {
      if (acc.netBalance > 0) displayCredit = acc.netBalance;
      else displayDebit = Math.abs(acc.netBalance);
    }

    totalDebit += displayDebit;
    totalCredit += displayCredit;

    const row = summarySheet.addRow([
      acc.accountNumber,
      acc.name,
      acc.type,
      acc.subType || "-",
      displayDebit,
      displayCredit,
      acc.netBalance
    ]);

    row.getCell(5).numFmt = "#,##0.00";
    row.getCell(6).numFmt = "#,##0.00";
    row.getCell(7).numFmt = "#,##0.00";
  });

  // Range Totals Row
  const totalRow = summarySheet.addRow([
    "TOTAL (EXPORTED RANGE)",
    "",
    "",
    "",
    totalDebit,
    totalCredit,
    totalDebit - totalCredit
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  totalRow.getCell(5).numFmt = "#,##0.00";
  totalRow.getCell(6).numFmt = "#,##0.00";
  totalRow.getCell(7).numFmt = "#,##0.00";

  // Auto column width
  summarySheet.columns.forEach((col, i) => {
    col.width = i === 1 ? 32 : 22;
  });

  await triggerDownload(workbook, options?.fileName || `Trial_Balance_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   2. PROFIT & LOSS EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportProfitAndLossExcel(
  pnlData: any,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const periodStr = `Period: ${
    options?.startDate ? new Date(options.startDate).toLocaleDateString("en-GB") : "Inception"
  } to ${options?.endDate ? new Date(options.endDate).toLocaleDateString("en-GB") : new Date().toLocaleDateString("en-GB")}`;

  const sheet = workbook.addWorksheet("Profit & Loss Statement");
  addCorporateHeader(sheet, "Profit & Loss Statement (Income Statement)", periodStr);

  const addSectionHeader = (title: string) => {
    const row = sheet.addRow([title, "", "", ""]);
    sheet.mergeCells(`A${row.number}:D${row.number}`);
    row.getCell(1).font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    row.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  };

  const addSubHeader = () => {
    const row = sheet.addRow(["Account Code", "Account Name", "Category", "Net Amount (AED)"]);
    row.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    });
    row.getCell(4).alignment = { horizontal: "right" };
  };

  // Section 1: Revenue
  addSectionHeader("REVENUE & OPERATING INCOME");
  addSubHeader();
  (pnlData.incomeAccounts || pnlData.revenues || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.type, acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const revTotalRow = sheet.addRow(["TOTAL REVENUE", "", "", pnlData.totalIncome || pnlData.totalRevenue || 0]);
  revTotalRow.getCell(4).numFmt = "#,##0.00";
  revTotalRow.font = { bold: true };
  sheet.addRow([]);

  // Section 2: COGS
  addSectionHeader("COST OF GOODS SOLD (COGS)");
  addSubHeader();
  (pnlData.cogs || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "COGS", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const cogsTotalRow = sheet.addRow(["TOTAL COST OF GOODS SOLD", "", "", pnlData.totalCogs || 0]);
  cogsTotalRow.getCell(4).numFmt = "#,##0.00";
  cogsTotalRow.font = { bold: true };
  sheet.addRow([]);

  // Gross Profit Line
  const gpRow = sheet.addRow(["GROSS PROFIT", "", "", pnlData.grossProfit || 0]);
  gpRow.eachCell((c) => {
    c.font = { bold: true, size: 12, color: { argb: "FF07292A" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  gpRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Section 3: Operating Expenses
  addSectionHeader("OPERATING EXPENSES");
  addSubHeader();
  (pnlData.operatingExpenses || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "EXPENSE", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const opexTotalRow = sheet.addRow(["TOTAL OPERATING EXPENSES", "", "", pnlData.totalOperatingExpenses || 0]);
  opexTotalRow.getCell(4).numFmt = "#,##0.00";
  opexTotalRow.font = { bold: true };
  sheet.addRow([]);

  // Net Profit Line
  const npRow = sheet.addRow(["NET PROFIT / (LOSS)", "", "", pnlData.netProfit || 0]);
  npRow.eachCell((c) => {
    c.font = { bold: true, size: 13, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  npRow.getCell(4).numFmt = "#,##0.00";

  sheet.columns.forEach((col, i) => {
    col.width = i === 1 ? 35 : 22;
  });

  await triggerDownload(workbook, options?.fileName || `Profit_And_Loss_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   3. BALANCE SHEET EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportBalanceSheetExcel(
  bsData: any,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const asOfStr = options?.asOfDate
    ? `As of ${new Date(options.asOfDate).toLocaleDateString("en-GB")}`
    : `As of ${new Date().toLocaleDateString("en-GB")}`;

  const sheet = workbook.addWorksheet("Balance Sheet");
  addCorporateHeader(sheet, "Balance Sheet (Financial Position)", asOfStr);

  const addCategoryHeader = (name: string) => {
    const row = sheet.addRow([name, "", "", ""]);
    sheet.mergeCells(`A${row.number}:D${row.number}`);
    row.getCell(1).font = { bold: true, size: 11, color: { argb: "FFFFFFFF" } };
    row.getCell(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  };

  const addSubHeader = () => {
    const row = sheet.addRow(["Account Code", "Account Name", "Sub-Category", "Net Amount (AED)"]);
    row.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    });
    row.getCell(4).alignment = { horizontal: "right" };
  };

  // ASSETS
  addCategoryHeader("1. ASSETS");
  addSubHeader();
  (bsData.assets || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "ASSET", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const assetTotalRow = sheet.addRow(["TOTAL ASSETS", "", "", bsData.totalAssets || 0]);
  assetTotalRow.font = { bold: true, size: 11 };
  assetTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // LIABILITIES
  addCategoryHeader("2. LIABILITIES");
  addSubHeader();
  (bsData.liabilities || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "LIABILITY", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const liabTotalRow = sheet.addRow(["TOTAL LIABILITIES", "", "", bsData.totalLiabilities || 0]);
  liabTotalRow.font = { bold: true, size: 11 };
  liabTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // EQUITY
  addCategoryHeader("3. EQUITY");
  addSubHeader();
  (bsData.equities || []).forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "EQUITY", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const npRow = sheet.addRow(["-", "Retained Earnings / Net Profit (Current Period)", "EQUITY", bsData.netProfit || 0]);
  npRow.getCell(4).numFmt = "#,##0.00";

  const eqTotalRow = sheet.addRow(["TOTAL EQUITY", "", "", bsData.totalEquity || 0]);
  eqTotalRow.font = { bold: true, size: 11 };
  eqTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // TOTAL LIABILITIES & EQUITY
  const grandTotalRow = sheet.addRow(["TOTAL LIABILITIES & EQUITY", "", "", (bsData.totalLiabilities || 0) + (bsData.totalEquity || 0)]);
  grandTotalRow.eachCell((c) => {
    c.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  grandTotalRow.getCell(4).numFmt = "#,##0.00";

  sheet.columns.forEach((col, i) => {
    col.width = i === 1 ? 35 : 22;
  });

  await triggerDownload(workbook, options?.fileName || `Balance_Sheet_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   4. SUBLEDGER EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportSubledgerExcel(
  accountInfo: any,
  transactions: any[],
  openingBalance: number,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const { slicedData, isSliced, startIdx, endIdx } = sliceDataByPageRange(transactions, options);

  const periodStr = `Account: ${accountInfo?.accountNumber || ""} - ${accountInfo?.name || "Subledger"} | Range: ${
    isSliced ? `Records ${startIdx + 1} to ${endIdx} of ${transactions.length}` : `All ${transactions.length} Transactions`
  }`;

  // Tab 1: Transactions Sheet
  const sheet = workbook.addWorksheet("Subledger Transactions");
  addCorporateHeader(sheet, `Subledger Report: ${accountInfo?.name || ""}`, periodStr);

  const headerRow = sheet.addRow(["Date", "Voucher / Ref", "Description", "Debit (AED)", "Credit (AED)", "Running Balance (AED)"]);
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
  });

  // Opening balance row
  const obRow = sheet.addRow(["-", "OPENING BALANCE", "Balance brought forward", 0, 0, openingBalance]);
  obRow.font = { italic: true, bold: true };
  obRow.getCell(6).numFmt = "#,##0.00";

  let sumDebit = 0;
  let sumCredit = 0;

  slicedData.forEach((tx) => {
    sumDebit += tx.debit || 0;
    sumCredit += tx.credit || 0;

    const row = sheet.addRow([
      tx.date ? new Date(tx.date).toLocaleDateString("en-GB") : "-",
      tx.reference || "-",
      tx.description || "-",
      tx.debit || 0,
      tx.credit || 0,
      tx.runningBalance || 0
    ]);

    row.getCell(4).numFmt = "#,##0.00";
    row.getCell(5).numFmt = "#,##0.00";
    row.getCell(6).numFmt = "#,##0.00";
  });

  // Totals Row
  const totalRow = sheet.addRow(["RANGE TOTAL", "", "", sumDebit, sumCredit, slicedData[slicedData.length - 1]?.runningBalance ?? openingBalance]);
  totalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  totalRow.getCell(4).numFmt = "#,##0.00";
  totalRow.getCell(5).numFmt = "#,##0.00";
  totalRow.getCell(6).numFmt = "#,##0.00";

  sheet.columns.forEach((col, i) => {
    col.width = i === 2 ? 40 : 20;
  });

  await triggerDownload(workbook, options?.fileName || `Subledger_${accountInfo?.accountNumber || "Report"}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   5. VAT RETURN EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportVatReturnExcel(
  vatData: any,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const periodStr = `Tax Period: ${
    options?.startDate ? new Date(options.startDate).toLocaleDateString("en-GB") : "Start"
  } to ${options?.endDate ? new Date(options.endDate).toLocaleDateString("en-GB") : "End"}`;

  const sheet = workbook.addWorksheet("VAT Return Summary");
  addCorporateHeader(sheet, "UAE Federal Tax Authority (FTA) VAT Return", periodStr);

  const headerRow = sheet.addRow(["Box #", "Description / Classification", "Amount (AED)"]);
  headerRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
  });

  const row1 = sheet.addRow(["Box 1", "Output VAT (Standard Rated Sales Tax Collected)", vatData.outputVat || 0]);
  row1.getCell(3).numFmt = "#,##0.00";

  const row2 = sheet.addRow(["Box 9", "Input VAT (Standard Rated Expenses / Recoverable Tax Paid)", vatData.inputVat || 0]);
  row2.getCell(3).numFmt = "#,##0.00";

  const netRow = sheet.addRow(["Box 12", "NET VAT PAYABLE / (RECLAIMABLE) TO FTA", vatData.netVatDue || 0]);
  netRow.eachCell((c) => {
    c.font = { bold: true, size: 12, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  netRow.getCell(3).numFmt = "#,##0.00";

  sheet.columns.forEach((col, i) => {
    col.width = i === 1 ? 55 : 25;
  });

  await triggerDownload(workbook, options?.fileName || `VAT_Return_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   6. AR AGING EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportArAgingExcel(
  agingData: any[],
  totals: any,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const { slicedData, isSliced, startIdx, endIdx } = sliceDataByPageRange(agingData, options);
  const infoStr = isSliced
    ? `Accounts Receivable Aging (Records ${startIdx + 1} to ${endIdx} of ${agingData.length})`
    : `Accounts Receivable Aging (All ${agingData.length} Customers)`;

  const sheet = workbook.addWorksheet("AR Aging Summary");
  addCorporateHeader(sheet, "Accounts Receivable (AR) Aging Report", infoStr);

  const headers = ["Client / Customer Name", "Total Outstanding", "Current (0-30 Days)", "1-30 Days Overdue", "31-60 Days Overdue", "61-90 Days Overdue", "90+ Days Overdue"];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
  });

  let rangeTotal = 0;
  let rangeCurrent = 0;
  let range1_30 = 0;
  let range31_60 = 0;
  let range61_90 = 0;
  let range90Plus = 0;

  slicedData.forEach((row) => {
    rangeTotal += row.total || 0;
    rangeCurrent += row.current || 0;
    range1_30 += row.days_1_30 || 0;
    range31_60 += row.days_31_60 || 0;
    range61_90 += row.days_61_90 || 0;
    range90Plus += row.days_90_plus || 0;

    const r = sheet.addRow([
      row.name,
      row.total || 0,
      row.current || 0,
      row.days_1_30 || 0,
      row.days_31_60 || 0,
      row.days_61_90 || 0,
      row.days_90_plus || 0
    ]);

    for (let col = 2; col <= 7; col++) {
      r.getCell(col).numFmt = "#,##0.00";
    }
  });

  // Range Totals Row
  const totalRow = sheet.addRow(["RANGE TOTAL", rangeTotal, rangeCurrent, range1_30, range31_60, range61_90, range90Plus]);
  totalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  for (let col = 2; col <= 7; col++) {
    totalRow.getCell(col).numFmt = "#,##0.00";
  }

  sheet.columns.forEach((col, i) => {
    col.width = i === 0 ? 35 : 20;
  });

  await triggerDownload(workbook, options?.fileName || `AR_Aging_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   7. AP AGING EXPORT
   ───────────────────────────────────────────────────────────────────────── */
export async function exportApAgingExcel(
  agingData: any[],
  totals: any,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Jedar Steel Factory L.L.C";
  workbook.created = new Date();

  const { slicedData, isSliced, startIdx, endIdx } = sliceDataByPageRange(agingData, options);
  const infoStr = isSliced
    ? `Accounts Payable Aging (Records ${startIdx + 1} to ${endIdx} of ${agingData.length})`
    : `Accounts Payable Aging (All ${agingData.length} Vendors)`;

  const sheet = workbook.addWorksheet("AP Aging Summary");
  addCorporateHeader(sheet, "Accounts Payable (AP) Aging Report", infoStr);

  const headers = ["Vendor / Supplier Name", "Total Outstanding", "Current (0-30 Days)", "1-30 Days Overdue", "31-60 Days Overdue", "61-90 Days Overdue", "90+ Days Overdue"];
  const headerRow = sheet.addRow(headers);
  headerRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
  });

  let rangeTotal = 0;
  let rangeCurrent = 0;
  let range1_30 = 0;
  let range31_60 = 0;
  let range61_90 = 0;
  let range90Plus = 0;

  slicedData.forEach((row) => {
    rangeTotal += row.total || 0;
    rangeCurrent += row.current || 0;
    range1_30 += row.days_1_30 || 0;
    range31_60 += row.days_31_60 || 0;
    range61_90 += row.days_61_90 || 0;
    range90Plus += row.days_90_plus || 0;

    const r = sheet.addRow([
      row.name,
      row.total || 0,
      row.current || 0,
      row.days_1_30 || 0,
      row.days_31_60 || 0,
      row.days_61_90 || 0,
      row.days_90_plus || 0
    ]);

    for (let col = 2; col <= 7; col++) {
      r.getCell(col).numFmt = "#,##0.00";
    }
  });

  // Range Totals Row
  const totalRow = sheet.addRow(["RANGE TOTAL", rangeTotal, rangeCurrent, range1_30, range31_60, range61_90, range90Plus]);
  totalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  for (let col = 2; col <= 7; col++) {
    totalRow.getCell(col).numFmt = "#,##0.00";
  }

  sheet.columns.forEach((col, i) => {
    col.width = i === 0 ? 35 : 20;
  });

  await triggerDownload(workbook, options?.fileName || `AP_Aging_${new Date().toISOString().split("T")[0]}.xlsx`);
}
