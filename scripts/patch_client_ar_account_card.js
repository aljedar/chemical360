const fs = require('fs');

const pagePath = 'src/app/dashboard/clients/[id]/page.tsx';
let pageContent = fs.readFileSync(pagePath, 'utf8').replace(/\r\n/g, '\n');

// 1. Add fetch for linked AR account
const fetchTarget = `  // Flatten job orders and invoices
  const allJobOrders = client.jobOrders
  const allInvoices = client.jobOrders.flatMap(jo => jo.invoices)`;

const fetchReplacement = `  // Fetch linked AR Ledger Account (Debtors 1205)
  const linkedArAccount = await prisma.ledgerAccount.findFirst({
    where: {
      OR: [
        { name: { contains: client.name, mode: 'insensitive' } },
        { accountNumber: client.clientCode || '' }
      ],
      accountNumber: { startsWith: '1205' }
    }
  })

  // Flatten job orders and invoices
  const allJobOrders = client.jobOrders
  const allInvoices = client.jobOrders.flatMap(jo => jo.invoices)

  const totalInvoiced = allInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0)
  const totalPaid = allInvoices.reduce((sum, inv) => sum + (inv.amountPaid || 0), 0)
  const arBalance = Math.max(0, totalInvoiced - totalPaid)`;

if (pageContent.includes(fetchTarget) && !pageContent.includes('linkedArAccount')) {
  pageContent = pageContent.replace(fetchTarget, fetchReplacement);
}

// 2. Replace Row 1 Stats Cards to include Invoiced & Outstanding AR Balance cards
const row1Target = `        {/* ROW 1: STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Documents</p>
              <h3 className="text-3xl font-black text-[#1D3534]">{totalDocuments}</h3>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500 shrink-0">
              <FileText className="h-8 w-8" />
            </div>
          </div>
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Approved Quote Value</p>
              <h3 className="text-3xl font-black text-[#1D3534]">{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-lg text-slate-400">AED</span></h3>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 shrink-0">
              <CheckCircle2 className="h-8 w-8" />
            </div>
          </div>
        </div>`;

const row1Replacement = `        {/* ROW 1: CUSTOMER ACCOUNT & FINANCIAL STATS CARDS */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Documents</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalDocuments}</h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Approved Quotes</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-500 shrink-0">
              <CheckCircle2 className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Total Invoiced</p>
              <h3 className="text-2xl font-black text-[#1D3534]">{totalInvoiced.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-sky-50 flex items-center justify-center text-sky-500 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/50 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">AR Balance Due</p>
              <h3 className="text-2xl font-black text-rose-600">{arBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })} <span className="text-xs text-slate-400">AED</span></h3>
            </div>
            <div className="h-12 w-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500 shrink-0">
              <Landmark className="h-6 w-6" />
            </div>
          </div>
        </div>

        {/* CUSTOMER GENERAL LEDGER ACCOUNT LINK BANNER */}
        <div className="bg-gradient-to-r from-[#1D3534] to-[#17686F] p-6 rounded-[2rem] text-white shadow-xl shadow-[#1D3534]/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center text-teal-200 shrink-0 border border-white/10">
              <Landmark className="h-7 w-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-teal-300">Linked Customer AR Account</span>
                <Badge className="bg-teal-400/20 text-teal-200 border-0 rounded-md text-[9px] font-bold">1205 DEBTORS</Badge>
              </div>
              <h2 className="text-xl font-black tracking-tight text-white mt-1">
                {linkedArAccount ? '[' + linkedArAccount.accountNumber + '] ' + linkedArAccount.name : '[' + (client.clientCode || '1205') + '] ' + client.name}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto justify-end">
            {linkedArAccount && (
              <Link 
                href={'/dashboard/accounts/reports/subledger?account=' + linkedArAccount.accountNumber}
                className="px-5 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl font-bold text-xs flex items-center gap-2 border border-white/20 transition-all shadow-sm shrink-0"
              >
                <ExternalLink className="h-4 w-4" /> Open GL Subledger
              </Link>
            )}
            <Link 
              href={'/dashboard/accounts/payments-received?client=' + encodeURIComponent(client.name)}
              className="px-5 py-3 bg-teal-500 hover:bg-teal-400 text-white rounded-xl font-bold text-xs flex items-center gap-2 transition-all shadow-md shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" /> Record Payment
            </Link>
          </div>
        </div>`;

if (pageContent.includes(row1Target)) {
  pageContent = pageContent.replace(row1Target, row1Replacement);
  fs.writeFileSync(pagePath, pageContent, 'utf8');
  console.log('✓ Successfully patched client detail page to display Customer AR Account Link and Financial Cards');
} else {
  console.log('⚠️ row1Target not matched in page.tsx');
}
