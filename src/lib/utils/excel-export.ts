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
   1. TRIAL BALANCE EXPORT (Structured by Category Banners & Subtotals)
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

  // Sheet 1: Structured Trial Balance
  const sheet = workbook.addWorksheet("Trial Balance");
  addCorporateHeader(sheet, "Trial Balance Report", rangeInfoStr);

  const headers = ["Account Code", "Account Name", "Category / Type", "Parent Group", "Total Debit (AED)", "Total Credit (AED)", "Net Balance (AED)"];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 22;
  headerRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
  });
  headerRow.getCell(5).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(6).alignment = { vertical: "middle", horizontal: "right" };
  headerRow.getCell(7).alignment = { vertical: "middle", horizontal: "right" };

  // Group accounts by category type
  const categoryOrder = ["ASSET", "LIABILITY", "EQUITY", "REVENUE", "INCOME", "EXPENSE"];
  const grouped = new Map<string, any[]>();

  slicedData.forEach((acc) => {
    const cat = acc.type || "OTHER";
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(acc);
  });

  // Sort categories according to canonical accounting order
  const sortedCategories = Array.from(grouped.keys()).sort((a, b) => {
    const ia = categoryOrder.indexOf(a);
    const ib = categoryOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  let grandDebit = 0;
  let grandCredit = 0;

  sortedCategories.forEach((cat) => {
    const catAccounts = grouped.get(cat)!;

    // Category Header Banner Row
    const bannerRow = sheet.addRow([`▶ CATEGORY: ${cat} (${catAccounts.length} ACCOUNTS)`, "", "", "", "", "", ""]);
    sheet.mergeCells(`A${bannerRow.number}:G${bannerRow.number}`);
    bannerRow.height = 24;
    const bannerCell = bannerRow.getCell(1);
    bannerCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    bannerCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
    bannerCell.alignment = { vertical: "middle", horizontal: "left" };

    let catDebit = 0;
    let catCredit = 0;

    catAccounts
      .sort((a, b) => a.accountNumber.localeCompare(b.accountNumber))
      .forEach((acc) => {
        let displayDebit = 0;
        let displayCredit = 0;
        if (["ASSET", "EXPENSE"].includes(acc.type)) {
          if (acc.netBalance > 0) displayDebit = acc.netBalance;
          else displayCredit = Math.abs(acc.netBalance);
        } else {
          if (acc.netBalance > 0) displayCredit = acc.netBalance;
          else displayDebit = Math.abs(acc.netBalance);
        }

        catDebit += displayDebit;
        catCredit += displayCredit;
        grandDebit += displayDebit;
        grandCredit += displayCredit;

        const row = sheet.addRow([
          acc.accountNumber,
          acc.name,
          acc.type,
          acc.subType || "-",
          displayDebit,
          displayCredit,
          acc.netBalance
        ]);
        row.height = 20;

        row.getCell(5).numFmt = "#,##0.00";
        row.getCell(6).numFmt = "#,##0.00";
        row.getCell(7).numFmt = "#,##0.00";
      });

    // Category Subtotal Row
    const subtotalRow = sheet.addRow([
      `SUBTOTAL: ${cat}`,
      "",
      "",
      "",
      catDebit,
      catCredit,
      catDebit - catCredit
    ]);
    subtotalRow.height = 22;
    subtotalRow.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF1D3534" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
    });
    subtotalRow.getCell(5).numFmt = "#,##0.00";
    subtotalRow.getCell(6).numFmt = "#,##0.00";
    subtotalRow.getCell(7).numFmt = "#,##0.00";

    sheet.addRow([]); // Blank spacer between categories
  });

  // Grand Total Equilibrium Row
  const totalRow = sheet.addRow([
    "GRAND TOTAL EQUILIBRIUM",
    "",
    "",
    "",
    grandDebit,
    grandCredit,
    grandDebit - grandCredit
  ]);
  totalRow.height = 26;
  totalRow.eachCell((cell) => {
    cell.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  totalRow.getCell(5).numFmt = "#,##0.00";
  totalRow.getCell(6).numFmt = "#,##0.00";
  totalRow.getCell(7).numFmt = "#,##0.00";

  // Column Widths
  sheet.columns = [
    { width: 16 }, // Account Code
    { width: 36 }, // Account Name
    { width: 18 }, // Type
    { width: 22 }, // SubType
    { width: 22 }, // Debit
    { width: 22 }, // Credit
    { width: 22 }  // Net
  ];

  await triggerDownload(workbook, options?.fileName || `Trial_Balance_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   2. PROFIT & LOSS EXPORT (Structured Section Banners & Totals)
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

  const sheet = workbook.addWorksheet("Profit & Loss");
  addCorporateHeader(sheet, "Profit & Loss Statement (Income Statement)", periodStr);

  const addCategoryBanner = (title: string, count: number) => {
    const row = sheet.addRow([`▶ ${title.toUpperCase()} (${count} ACCOUNTS)`, "", "", ""]);
    sheet.mergeCells(`A${row.number}:D${row.number}`);
    row.height = 24;
    const c = row.getCell(1);
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  };

  const addSubHeader = () => {
    const row = sheet.addRow(["Account Code", "Account Name", "Category", "Net Amount (AED)"]);
    row.height = 20;
    row.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    });
    row.getCell(4).alignment = { horizontal: "right" };
  };

  // Section 1: Revenue
  const incomeAccs = pnlData.incomeAccounts || pnlData.revenues || [];
  addCategoryBanner("1. REVENUE & OPERATING INCOME", incomeAccs.length);
  addSubHeader();
  incomeAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.type, acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const revTotalRow = sheet.addRow(["TOTAL REVENUE", "", "", pnlData.totalIncome || pnlData.totalRevenue || 0]);
  revTotalRow.height = 22;
  revTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  revTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Section 2: COGS
  const cogsAccs = pnlData.cogs || [];
  addCategoryBanner("2. COST OF GOODS SOLD (COGS)", cogsAccs.length);
  addSubHeader();
  cogsAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "COGS", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const cogsTotalRow = sheet.addRow(["TOTAL COST OF GOODS SOLD", "", "", pnlData.totalCogs || 0]);
  cogsTotalRow.height = 22;
  cogsTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  cogsTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Gross Profit Banner Line
  const gpRow = sheet.addRow(["GROSS PROFIT", "", "", pnlData.grossProfit || 0]);
  gpRow.height = 24;
  gpRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FF07292A" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFB2DFDB" } };
  });
  gpRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Section 3: Operating Expenses
  const opexAccs = pnlData.operatingExpenses || [];
  addCategoryBanner("3. OPERATING EXPENSES", opexAccs.length);
  addSubHeader();
  opexAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "EXPENSE", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const opexTotalRow = sheet.addRow(["TOTAL OPERATING EXPENSES", "", "", pnlData.totalOperatingExpenses || 0]);
  opexTotalRow.height = 22;
  opexTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  opexTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Net Profit Highlight Line
  const npRow = sheet.addRow(["NET PROFIT / (LOSS)", "", "", pnlData.netProfit || 0]);
  npRow.height = 26;
  npRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 13, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  npRow.getCell(4).numFmt = "#,##0.00";

  sheet.columns = [
    { width: 18 },
    { width: 38 },
    { width: 22 },
    { width: 25 }
  ];

  await triggerDownload(workbook, options?.fileName || `Profit_And_Loss_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   3. BALANCE SHEET EXPORT (Structured Category Banners & Equation Check)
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

  const addCategoryBanner = (name: string, count: number) => {
    const row = sheet.addRow([`▶ ${name.toUpperCase()} (${count} ACCOUNTS)`, "", "", ""]);
    sheet.mergeCells(`A${row.number}:D${row.number}`);
    row.height = 24;
    const c = row.getCell(1);
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  };

  const addSubHeader = () => {
    const row = sheet.addRow(["Account Code", "Account Name", "Category", "Net Amount (AED)"]);
    row.height = 20;
    row.eachCell((cell) => {
      cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    });
    row.getCell(4).alignment = { horizontal: "right" };
  };

  // 1. ASSETS
  const assetAccs = bsData.assets || [];
  addCategoryBanner("1. ASSETS", assetAccs.length);
  addSubHeader();
  assetAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "ASSET", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const assetTotalRow = sheet.addRow(["TOTAL ASSETS", "", "", bsData.totalAssets || 0]);
  assetTotalRow.height = 22;
  assetTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  assetTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // 2. LIABILITIES
  const liabAccs = bsData.liabilities || [];
  addCategoryBanner("2. LIABILITIES", liabAccs.length);
  addSubHeader();
  liabAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "LIABILITY", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const liabTotalRow = sheet.addRow(["TOTAL LIABILITIES", "", "", bsData.totalLiabilities || 0]);
  liabTotalRow.height = 22;
  liabTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  liabTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // 3. EQUITY
  const eqAccs = bsData.equities || [];
  addCategoryBanner("3. EQUITY", eqAccs.length + 1);
  addSubHeader();
  eqAccs.forEach((acc: any) => {
    const row = sheet.addRow([acc.accountNumber, acc.name, acc.subType || "EQUITY", acc.netBalance]);
    row.getCell(4).numFmt = "#,##0.00";
  });
  const npRow = sheet.addRow(["-", "Retained Earnings / Current Period Net Profit", "EQUITY", bsData.netProfit || 0]);
  npRow.getCell(4).numFmt = "#,##0.00";

  const eqTotalRow = sheet.addRow(["TOTAL EQUITY", "", "", bsData.totalEquity || 0]);
  eqTotalRow.height = 22;
  eqTotalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FF1D3534" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0F2F1" } };
  });
  eqTotalRow.getCell(4).numFmt = "#,##0.00";
  sheet.addRow([]);

  // TOTAL LIABILITIES & EQUITY
  const grandTotalRow = sheet.addRow(["TOTAL LIABILITIES & EQUITY", "", "", (bsData.totalLiabilities || 0) + (bsData.totalEquity || 0)]);
  grandTotalRow.height = 26;
  grandTotalRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  grandTotalRow.getCell(4).numFmt = "#,##0.00";

  sheet.columns = [
    { width: 18 },
    { width: 38 },
    { width: 22 },
    { width: 25 }
  ];

  await triggerDownload(workbook, options?.fileName || `Balance_Sheet_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   4. SUBLEDGER EXPORT (Account Banners & Transaction Lines)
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

  const sheet = workbook.addWorksheet("Subledger");
  addCorporateHeader(sheet, `Subledger Report: ${accountInfo?.name || ""}`, periodStr);

  // Account Banner
  const bannerRow = sheet.addRow([`▶ ACCOUNT: ${accountInfo?.accountNumber || ""} — ${accountInfo?.name || "SUBLEDGER"}`, "", "", "", "", ""]);
  sheet.mergeCells(`A${bannerRow.number}:F${bannerRow.number}`);
  bannerRow.height = 24;
  const bCell = bannerRow.getCell(1);
  bCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  bCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };

  const headerRow = sheet.addRow(["Date", "Voucher / Ref", "Description / Narration", "Debit (AED)", "Credit (AED)", "Running Balance (AED)"]);
  headerRow.height = 20;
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

  // Subtotal / Totals Row
  const totalRow = sheet.addRow(["CLOSING TOTAL", "", "", sumDebit, sumCredit, slicedData[slicedData.length - 1]?.runningBalance ?? openingBalance]);
  totalRow.height = 24;
  totalRow.eachCell((c) => {
    c.font = { bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  totalRow.getCell(4).numFmt = "#,##0.00";
  totalRow.getCell(5).numFmt = "#,##0.00";
  totalRow.getCell(6).numFmt = "#,##0.00";

  sheet.columns = [
    { width: 16 },
    { width: 22 },
    { width: 42 },
    { width: 20 },
    { width: 20 },
    { width: 24 }
  ];

  await triggerDownload(workbook, options?.fileName || `Subledger_${accountInfo?.accountNumber || "Report"}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   5. VAT RETURN EXPORT (Structured Box Banners & Breakdown)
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

  const sheet = workbook.addWorksheet("VAT Return Form 201");
  addCorporateHeader(sheet, "UAE Federal Tax Authority (FTA) VAT Return Form 201", periodStr);

  const addBoxBanner = (title: string) => {
    const row = sheet.addRow([`▶ ${title}`, "", ""]);
    sheet.mergeCells(`A${row.number}:C${row.number}`);
    row.height = 24;
    const c = row.getCell(1);
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  };

  const addHeader = () => {
    const row = sheet.addRow(["FTA Box #", "Description / Classification", "Amount (AED)"]);
    row.height = 20;
    row.eachCell((c) => {
      c.font = { bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
    });
  };

  // Section 1: Output VAT
  addBoxBanner("SECTION 1: OUTPUT VAT (SALES & OTHER OUTPUTS)");
  addHeader();
  const row1 = sheet.addRow(["Box 1a", "Standard rated supplies in UAE (5%)", vatData.outputVat || 0]);
  row1.getCell(3).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Section 2: Input VAT
  addBoxBanner("SECTION 2: INPUT VAT (PURCHASES & RECOVERABLE EXPENSES)");
  addHeader();
  const row2 = sheet.addRow(["Box 9a", "Standard rated expenses in UAE (5%)", vatData.inputVat || 0]);
  row2.getCell(3).numFmt = "#,##0.00";
  sheet.addRow([]);

  // Section 3: Net VAT
  addBoxBanner("SECTION 3: NET VAT DUE TO / (RECLAIMABLE FROM) FTA");
  const netRow = sheet.addRow(["Box 12", "NET VAT PAYABLE / (RECLAIMABLE)", vatData.netVatDue || 0]);
  netRow.height = 26;
  netRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 12, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
  });
  netRow.getCell(3).numFmt = "#,##0.00";

  sheet.columns = [
    { width: 16 },
    { width: 55 },
    { width: 25 }
  ];

  await triggerDownload(workbook, options?.fileName || `VAT_Return_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   6. AR AGING EXPORT (Structured Aging Bucket Banners & Subtotals)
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

  const sheet = workbook.addWorksheet("AR Aging");
  addCorporateHeader(sheet, "Accounts Receivable (AR) Aging Report", infoStr);

  const headers = ["Client / Customer Name", "Total Outstanding", "Current (0-30 Days)", "1-30 Days Overdue", "31-60 Days Overdue", "61-90 Days Overdue", "90+ Days Overdue"];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 22;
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
    r.height = 20;

    for (let col = 2; col <= 7; col++) {
      r.getCell(col).numFmt = "#,##0.00";
    }
  });

  // Range Totals Row
  const totalRow = sheet.addRow(["GRAND TOTAL AR OUTSTANDING", rangeTotal, rangeCurrent, range1_30, range31_60, range61_90, range90Plus]);
  totalRow.height = 26;
  totalRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  for (let col = 2; col <= 7; col++) {
    totalRow.getCell(col).numFmt = "#,##0.00";
  }

  sheet.columns = [
    { width: 38 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 }
  ];

  await triggerDownload(workbook, options?.fileName || `AR_Aging_${new Date().toISOString().split("T")[0]}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   7. AP AGING EXPORT (Structured Aging Bucket Banners & Subtotals)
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

  const sheet = workbook.addWorksheet("AP Aging");
  addCorporateHeader(sheet, "Accounts Payable (AP) Aging Report", infoStr);

  const headers = ["Vendor / Supplier Name", "Total Outstanding", "Current (0-30 Days)", "1-30 Days Overdue", "31-60 Days Overdue", "61-90 Days Overdue", "90+ Days Overdue"];
  const headerRow = sheet.addRow(headers);
  headerRow.height = 22;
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
    r.height = 20;

    for (let col = 2; col <= 7; col++) {
      r.getCell(col).numFmt = "#,##0.00";
    }
  });

  // Range Totals Row
  const totalRow = sheet.addRow(["GRAND TOTAL AP OUTSTANDING", rangeTotal, rangeCurrent, range1_30, range31_60, range61_90, range90Plus]);
  totalRow.height = 26;
  totalRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  for (let col = 2; col <= 7; col++) {
    totalRow.getCell(col).numFmt = "#,##0.00";
  }

  sheet.columns = [
    { width: 38 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 },
    { width: 22 }
  ];

  await triggerDownload(workbook, options?.fileName || `AP_Aging_${new Date().toISOString().split("T")[0]}.xlsx`);
}
