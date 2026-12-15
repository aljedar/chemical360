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
  periodInfo: string,
  maxColLetter: string = "G"
) {
  // Company Title Row
  sheet.mergeCells(`A1:${maxColLetter}1`);
  const compCell = sheet.getCell("A1");
  compCell.value = "ROCKANY CONSTRUCTION CHEMICALS";
  compCell.font = { name: "Calibri", size: 16, bold: true, color: { argb: "FFFFFFFF" } };
  compCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  compCell.alignment = { horizontal: "center", vertical: "middle" };

  // Subtitle / TRN Row
  sheet.mergeCells(`A2:${maxColLetter}2`);
  const subCell = sheet.getCell("A2");
  subCell.value = "CHEMICAL 360 FINANCIAL SYSTEM · TRN: 100609887900003";
  subCell.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FFE0F2F1" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13545A" } };
  subCell.alignment = { horizontal: "center", vertical: "middle" };

  // Report Name Row
  sheet.mergeCells(`A3:${maxColLetter}3`);
  const titleCell = sheet.getCell("A3");
  titleCell.value = reportTitle.toUpperCase();
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FF1D3534" } };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };

  // Date / Period Row
  sheet.mergeCells(`A4:${maxColLetter}4`);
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
  workbook.creator = "Rockany Construction Chemicals";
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
  workbook.creator = "Rockany Construction Chemicals";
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
  workbook.creator = "Rockany Construction Chemicals";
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
  workbook.creator = "Rockany Construction Chemicals";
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

export async function exportAccountLedgerExcel(
  accountInfo: { accountNumber: string; name: string; type?: string },
  transactions: any[],
  openingBalance: number,
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Rockany Construction Chemicals";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet("Account Ledger");
  const periodStr = `Period: ${options?.startDate ? new Date(options.startDate).toLocaleDateString("en-GB") : "Start"} to ${options?.endDate ? new Date(options.endDate).toLocaleDateString("en-GB") : "Present"}`;
  addCorporateHeader(sheet, `Account Ledger: ${accountInfo.accountNumber} - ${accountInfo.name}`, periodStr);

  const bannerRow = sheet.addRow([`▶ ACCOUNT: ${accountInfo.accountNumber} — ${accountInfo.name} (${accountInfo.type || "LEDGER"})`, "", "", "", "", "", ""]);
  sheet.mergeCells(`A${bannerRow.number}:G${bannerRow.number}`);
  bannerRow.height = 24;
  const bCell = bannerRow.getCell(1);
  bCell.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
  bCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };

  const headerRow = sheet.addRow(["Date", "Voucher / Ref #", "Description / Narration", "Source", "Debit (AED)", "Credit (AED)", "Running Balance (AED)"]);
  headerRow.height = 20;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
  });

  const obRow = sheet.addRow(["-", "OPENING", "Balance brought forward (B/F)", "-", 0, 0, openingBalance]);
  obRow.font = { italic: true, bold: true };
  obRow.getCell(5).numFmt = "#,##0.00";
  obRow.getCell(6).numFmt = "#,##0.00";
  obRow.getCell(7).numFmt = "#,##0.00";

  let sumDebit = 0;
  let sumCredit = 0;

  transactions.forEach((tx) => {
    const d = Number(tx.debit) || 0;
    const c = Number(tx.credit) || 0;
    sumDebit += d;
    sumCredit += c;

    const row = sheet.addRow([
      tx.date ? new Date(tx.date).toLocaleDateString("en-GB") : "-",
      tx.reference || "-",
      tx.narration || tx.description || "-",
      (tx.source || "manual").toUpperCase(),
      d,
      c,
      tx.balance || 0
    ]);

    row.getCell(5).numFmt = "#,##0.00";
    row.getCell(6).numFmt = "#,##0.00";
    row.getCell(7).numFmt = "#,##0.00";
  });

  const totalRow = sheet.addRow([
    "CLOSING BALANCE",
    "",
    "Total Movements / Closing Balance (C/F)",
    "",
    sumDebit,
    sumCredit,
    transactions[transactions.length - 1]?.balance ?? openingBalance
  ]);
  totalRow.height = 24;
  totalRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
  });
  totalRow.getCell(5).numFmt = "#,##0.00";
  totalRow.getCell(6).numFmt = "#,##0.00";
  totalRow.getCell(7).numFmt = "#,##0.00";

  sheet.columns = [
    { width: 14 },
    { width: 20 },
    { width: 44 },
    { width: 16 },
    { width: 18 },
    { width: 18 },
    { width: 22 }
  ];

  await triggerDownload(workbook, options?.fileName || `Account_Ledger_${accountInfo.accountNumber}.xlsx`);
}

/* ─────────────────────────────────────────────────────────────────────────
   5. VAT RETURN EXPORT (Structured Box Banners & Breakdown)
   ───────────────────────────────────────────────────────────────────────── */
export async function exportVatReturnExcel(
  vatData: {
    sales?: { amount: number; vat: number; lines?: any[] };
    purchases?: { amount: number; vat: number; lines?: any[] };
    expenses?: { amount: number; vat: number; lines?: any[] };
    outputVat?: number;
    inputVat?: number;
    netVatDue?: number;
  },
  options?: ExportOptions
) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Rockany Construction Chemicals";
  workbook.created = new Date();

  const periodStr = `Tax Period: ${
    options?.startDate ? new Date(options.startDate).toLocaleDateString("en-GB") : "Start"
  } to ${options?.endDate ? new Date(options.endDate).toLocaleDateString("en-GB") : "End"}`;

  const salesAmount = vatData.sales?.amount ?? 0;
  const salesVat = vatData.sales?.vat ?? vatData.outputVat ?? 0;
  const salesLines = vatData.sales?.lines || [];

  const purchasesAmount = vatData.purchases?.amount ?? 0;
  const purchasesVat = vatData.purchases?.vat ?? 0;
  const purchasesLines = vatData.purchases?.lines || [];

  const expensesAmount = vatData.expenses?.amount ?? 0;
  const expensesVat = vatData.expenses?.vat ?? 0;
  const expensesLines = vatData.expenses?.lines || [];

  const totalInputVat = vatData.inputVat ?? (purchasesVat + expensesVat);
  const netVatDue = vatData.netVatDue ?? (salesVat - totalInputVat);

  const isMultiTab = options?.mode === "multi-tab";

  // Corporate banner generator for 6 columns (A:F)
  const addBoxBanner = (sheet: ExcelJS.Worksheet, title: string) => {
    const row = sheet.addRow([`▶ ${title}`, "", "", "", "", ""]);
    sheet.mergeCells(`A${row.number}:F${row.number}`);
    row.height = 24;
    const c = row.getCell(1);
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17686F" } };
    c.alignment = { vertical: "middle", horizontal: "left" };
  };

  const addSummaryHeader = (sheet: ExcelJS.Worksheet) => {
    const row = sheet.addRow(["FTA Box #", "Description / Classification", "", "", "Base Amount (AED)", "VAT Amount (AED)"]);
    sheet.mergeCells(`B${row.number}:D${row.number}`);
    row.height = 22;
    row.eachCell((c) => {
      c.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1D3534" } };
      c.alignment = { vertical: "middle" };
    });
    row.getCell(5).alignment = { horizontal: "right", vertical: "middle" };
    row.getCell(6).alignment = { horizontal: "right", vertical: "middle" };
  };

  const addTxHeader = (sheet: ExcelJS.Worksheet, vatLabel: string) => {
    const row = sheet.addRow(["Date", "Reference", "Description", "Source", "Base Amount (AED)", `${vatLabel} (AED)`]);
    row.height = 20;
    row.eachCell((c) => {
      c.font = { name: "Calibri", size: 9, bold: true, color: { argb: "FFFFFFFF" } };
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF334155" } };
      c.alignment = { vertical: "middle" };
    });
    row.getCell(5).alignment = { horizontal: "right", vertical: "middle" };
    row.getCell(6).alignment = { horizontal: "right", vertical: "middle" };
  };

  const setColumnWidths = (sheet: ExcelJS.Worksheet) => {
    sheet.columns = [
      { width: 14 }, // Date / FTA Box #
      { width: 22 }, // Reference / Description
      { width: 45 }, // Description / Details
      { width: 18 }, // Source
      { width: 22 }, // Base Amount
      { width: 22 }  // VAT Amount
    ];
  };

  // Sheet 1: Main VAT Return Summary + Embedded Transaction Drill-Down
  const sheet = workbook.addWorksheet("VAT Return Form 201");
  addCorporateHeader(sheet, "UAE Federal Tax Authority (FTA) VAT Return Form 201", periodStr, "F");
  setColumnWidths(sheet);

  // Section 1: Output VAT
  addBoxBanner(sheet, "SECTION 1: OUTPUT VAT (SALES & OTHER OUTPUTS)");
  addSummaryHeader(sheet);

  const row1 = sheet.addRow(["Box 1a", "Standard rated supplies in UAE (5%)", "", "", salesAmount, salesVat]);
  sheet.mergeCells(`B${row1.number}:D${row1.number}`);
  row1.height = 22;
  row1.getCell(1).font = { name: "Calibri", size: 10, bold: true };
  row1.getCell(5).numFmt = "#,##0.00";
  row1.getCell(6).numFmt = "#,##0.00";
  row1.getCell(5).font = { name: "Calibri", size: 10, bold: true };
  row1.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };

  if (salesLines.length > 0 && !isMultiTab) {
    sheet.addRow([]);
    const subTitleRow = sheet.addRow(["OUTPUT VAT TRANSACTIONS DRILL-DOWN", "", "", "", "", ""]);
    sheet.mergeCells(`A${subTitleRow.number}:F${subTitleRow.number}`);
    subTitleRow.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF17686F" } };

    const { slicedData: slicedSales } = sliceDataByPageRange(salesLines, options);
    addTxHeader(sheet, "Output VAT");

    slicedSales.forEach((l: any) => {
      const dateStr = l.date ? new Date(l.date).toLocaleDateString("en-GB") : "—";
      const sourceStr = l.invoiceNumber ? `Invoice ${l.invoiceNumber}` : (l.sourceType || "MANUAL");
      const r = sheet.addRow([dateStr, l.reference || "—", l.description || "—", sourceStr, l.baseAmount || 0, l.vatAmount || 0]);
      r.height = 19;
      r.getCell(5).numFmt = "#,##0.00";
      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(6).font = { color: { argb: "FFDC2626" } };
    });

    const totRow = sheet.addRow(["", "", "Total Output VAT (Period)", "", salesAmount, salesVat]);
    totRow.height = 22;
    totRow.getCell(3).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(5).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
    totRow.getCell(5).numFmt = "#,##0.00";
    totRow.getCell(6).numFmt = "#,##0.00";
  }

  sheet.addRow([]);

  // Section 2: Input VAT
  addBoxBanner(sheet, "SECTION 2: INPUT VAT (PURCHASES & OTHER INPUTS)");
  addSummaryHeader(sheet);

  const row2 = sheet.addRow(["Box 9a", "Standard rated purchases in UAE (5%)", "", "", purchasesAmount, purchasesVat]);
  sheet.mergeCells(`B${row2.number}:D${row2.number}`);
  row2.height = 22;
  row2.getCell(1).font = { name: "Calibri", size: 10, bold: true };
  row2.getCell(5).numFmt = "#,##0.00";
  row2.getCell(6).numFmt = "#,##0.00";
  row2.getCell(5).font = { name: "Calibri", size: 10, bold: true };
  row2.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF7C3AED" } };

  if (purchasesLines.length > 0 && !isMultiTab) {
    sheet.addRow([]);
    const subTitleRow = sheet.addRow(["INPUT VAT TRANSACTIONS DRILL-DOWN", "", "", "", "", ""]);
    sheet.mergeCells(`A${subTitleRow.number}:F${subTitleRow.number}`);
    subTitleRow.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF17686F" } };

    const { slicedData: slicedPurchases } = sliceDataByPageRange(purchasesLines, options);
    addTxHeader(sheet, "Purchase VAT");

    slicedPurchases.forEach((l: any) => {
      const dateStr = l.date ? new Date(l.date).toLocaleDateString("en-GB") : "—";
      const sourceStr = l.billNumber ? `Bill ${l.billNumber}` : (l.sourceType || "MANUAL");
      const r = sheet.addRow([dateStr, l.reference || "—", l.description || "—", sourceStr, l.baseAmount || 0, l.vatAmount || 0]);
      r.height = 19;
      r.getCell(5).numFmt = "#,##0.00";
      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(6).font = { color: { argb: "FF7C3AED" } };
    });

    const totRow = sheet.addRow(["", "", "Total Purchase VAT (Period)", "", purchasesAmount, purchasesVat]);
    totRow.height = 22;
    totRow.getCell(3).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(5).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF7C3AED" } };
    totRow.getCell(5).numFmt = "#,##0.00";
    totRow.getCell(6).numFmt = "#,##0.00";
  }

  sheet.addRow([]);

  // Section 3: Expenses VAT
  addBoxBanner(sheet, "SECTION 3: INPUT VAT (OPERATING EXPENSES)");
  addSummaryHeader(sheet);

  const row3 = sheet.addRow(["Box 9b", "Standard rated expenses in UAE (5%)", "", "", expensesAmount, expensesVat]);
  sheet.mergeCells(`B${row3.number}:D${row3.number}`);
  row3.height = 22;
  row3.getCell(1).font = { name: "Calibri", size: 10, bold: true };
  row3.getCell(5).numFmt = "#,##0.00";
  row3.getCell(6).numFmt = "#,##0.00";
  row3.getCell(5).font = { name: "Calibri", size: 10, bold: true };
  row3.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF7C3AED" } };

  if (expensesLines.length > 0 && !isMultiTab) {
    sheet.addRow([]);
    const subTitleRow = sheet.addRow(["EXPENSE VAT TRANSACTIONS DRILL-DOWN", "", "", "", "", ""]);
    sheet.mergeCells(`A${subTitleRow.number}:F${subTitleRow.number}`);
    subTitleRow.getCell(1).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF17686F" } };

    const { slicedData: slicedExpenses } = sliceDataByPageRange(expensesLines, options);
    addTxHeader(sheet, "Expense VAT");

    slicedExpenses.forEach((l: any) => {
      const dateStr = l.date ? new Date(l.date).toLocaleDateString("en-GB") : "—";
      const sourceStr = l.billNumber ? `Bill ${l.billNumber}` : (l.sourceType || "MANUAL");
      const r = sheet.addRow([dateStr, l.reference || "—", l.description || "—", sourceStr, l.baseAmount || 0, l.vatAmount || 0]);
      r.height = 19;
      r.getCell(5).numFmt = "#,##0.00";
      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(6).font = { color: { argb: "FF7C3AED" } };
    });

    const totRow = sheet.addRow(["", "", "Total Expense VAT (Period)", "", expensesAmount, expensesVat]);
    totRow.height = 22;
    totRow.getCell(3).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(5).font = { name: "Calibri", size: 10, bold: true };
    totRow.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF7C3AED" } };
    totRow.getCell(5).numFmt = "#,##0.00";
    totRow.getCell(6).numFmt = "#,##0.00";
  }

  sheet.addRow([]);

  // Section 4: Net VAT
  addBoxBanner(sheet, "SECTION 4: NET VAT DUE TO / (RECLAIMABLE FROM) FTA");
  const netRow = sheet.addRow(["Box 12", "NET VAT PAYABLE / (RECLAIMABLE)", "", "", "", netVatDue]);
  sheet.mergeCells(`B${netRow.number}:E${netRow.number}`);
  netRow.height = 26;
  netRow.eachCell((c) => {
    c.font = { name: "Calibri", size: 11, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF07292A" } };
    c.alignment = { vertical: "middle" };
  });
  netRow.getCell(6).alignment = { horizontal: "right", vertical: "middle" };
  netRow.getCell(6).numFmt = "#,##0.00";

  // If Multi-tab mode selected
  if (isMultiTab) {
    const salesSheet = workbook.addWorksheet("Output VAT (Sales)");
    addCorporateHeader(salesSheet, "Output VAT (Sales) Transactions", periodStr, "F");
    setColumnWidths(salesSheet);
    addTxHeader(salesSheet, "Output VAT");

    const { slicedData: slicedSales } = sliceDataByPageRange(salesLines, options);
    slicedSales.forEach((l: any) => {
      const dateStr = l.date ? new Date(l.date).toLocaleDateString("en-GB") : "—";
      const sourceStr = l.invoiceNumber ? `Invoice ${l.invoiceNumber}` : (l.sourceType || "MANUAL");
      const r = salesSheet.addRow([dateStr, l.reference || "—", l.description || "—", sourceStr, l.baseAmount || 0, l.vatAmount || 0]);
      r.height = 19;
      r.getCell(5).numFmt = "#,##0.00";
      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(6).font = { color: { argb: "FFDC2626" } };
    });

    const totSalesRow = salesSheet.addRow(["", "", "Total Output VAT", "", salesAmount, salesVat]);
    totSalesRow.height = 22;
    totSalesRow.getCell(3).font = { name: "Calibri", size: 10, bold: true };
    totSalesRow.getCell(5).font = { name: "Calibri", size: 10, bold: true };
    totSalesRow.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFDC2626" } };
    totSalesRow.getCell(5).numFmt = "#,##0.00";
    totSalesRow.getCell(6).numFmt = "#,##0.00";

    const purchasesSheet = workbook.addWorksheet("Input VAT (Purchases)");
    addCorporateHeader(purchasesSheet, "Input VAT (Purchases & Expenses) Transactions", periodStr, "F");
    setColumnWidths(purchasesSheet);
    addTxHeader(purchasesSheet, "Input VAT");

    const { slicedData: slicedPurchases } = sliceDataByPageRange(purchasesLines, options);
    slicedPurchases.forEach((l: any) => {
      const dateStr = l.date ? new Date(l.date).toLocaleDateString("en-GB") : "—";
      const sourceStr = l.billNumber ? `Bill ${l.billNumber}` : (l.sourceType || "MANUAL");
      const r = purchasesSheet.addRow([dateStr, l.reference || "—", l.description || "—", sourceStr, l.baseAmount || 0, l.vatAmount || 0]);
      r.height = 19;
      r.getCell(5).numFmt = "#,##0.00";
      r.getCell(6).numFmt = "#,##0.00";
      r.getCell(6).font = { color: { argb: "FF7C3AED" } };
    });

    const totPurchasesRow = purchasesSheet.addRow(["", "", "Total Input VAT", "", purchasesAmount, purchasesVat]);
    totPurchasesRow.height = 22;
    totPurchasesRow.getCell(3).font = { name: "Calibri", size: 10, bold: true };
    totPurchasesRow.getCell(5).font = { name: "Calibri", size: 10, bold: true };
    totPurchasesRow.getCell(6).font = { name: "Calibri", size: 10, bold: true, color: { argb: "FF7C3AED" } };
    totPurchasesRow.getCell(5).numFmt = "#,##0.00";
    totPurchasesRow.getCell(6).numFmt = "#,##0.00";
  }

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
  workbook.creator = "Rockany Construction Chemicals";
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
  workbook.creator = "Rockany Construction Chemicals";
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
