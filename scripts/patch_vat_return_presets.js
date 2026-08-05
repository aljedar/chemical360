const fs = require('fs');

const vatPath = 'src/app/dashboard/accounts/reports/vat-return/page.tsx';
let vatContent = fs.readFileSync(vatPath, 'utf8').replace(/\r\n/g, '\n');

const oldHeaderControls = `      {/* Date picker */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-6">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period Start</p>
              <input
                type="date"
                value={format(startDate, "yyyy-MM-dd")}
                onChange={e => setStartDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period End</p>
              <input
                type="date"
                value={format(endDate, "yyyy-MM-dd")}
                onChange={e => setEndDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <Button
              onClick={fetchReport}
              disabled={loading}
              className="mt-4 bg-[#17686F] hover:bg-[#125358] text-white font-bold text-xs uppercase tracking-widest rounded-xl h-10 px-6 shadow-md shadow-[#17686F]/20"
            >
              {loading ? "Generating..." : "Generate Return"}
            </Button>
          </div>
        </div>`;

const newHeaderControls = `      {/* Date picker with Quick Presets */}
      <div className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/20 overflow-hidden">
        <div className="p-6 border-b border-slate-100 space-y-4 bg-slate-50">
          {/* Presets Bar */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-2">Quick Tax Period:</span>
            <button
              onClick={() => {
                const s = startOfMonth(new Date());
                const e = endOfMonth(new Date());
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Current Month ({format(new Date(), "MMM yyyy")})
            </button>

            <button
              onClick={() => {
                const s = startOfMonth(subMonths(new Date(), 1));
                const e = endOfMonth(subMonths(new Date(), 1));
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Previous Month ({format(subMonths(new Date(), 1), "MMM yyyy")})
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 3, 1);
                const e = new Date(new Date().getFullYear(), 5, 30);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Q2 (Apr – Jun)
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 6, 1);
                const e = new Date(new Date().getFullYear(), 8, 30);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Q3 (Jul – Sep)
            </button>

            <button
              onClick={() => {
                const s = new Date(new Date().getFullYear(), 0, 1);
                const e = new Date(new Date().getFullYear(), 11, 31);
                setStartDate(s); setEndDate(e);
                generateVATReturn(s, e).then(setData);
              }}
              className="px-3 py-1.5 bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200 rounded-lg font-black text-[10px] uppercase tracking-wider transition-all"
            >
              Full Year {new Date().getFullYear()}
            </button>
          </div>

          <div className="flex items-center gap-6 pt-2 border-t border-slate-200/60">
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period Start</p>
              <input
                type="date"
                value={format(startDate, "yyyy-MM-dd")}
                onChange={e => setStartDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Tax Period End</p>
              <input
                type="date"
                value={format(endDate, "yyyy-MM-dd")}
                onChange={e => setEndDate(new Date(e.target.value))}
                className="bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 outline-none focus:ring-2 focus:ring-[#17686F]/20"
              />
            </div>
            <Button
              onClick={fetchReport}
              disabled={loading}
              className="mt-4 bg-[#17686F] hover:bg-[#125358] text-white font-bold text-xs uppercase tracking-widest rounded-xl h-10 px-6 shadow-md shadow-[#17686F]/20"
            >
              {loading ? "Generating..." : "Generate Return"}
            </Button>
          </div>
        </div>`;

if (vatContent.includes(oldHeaderControls)) {
  vatContent = vatContent.replace(oldHeaderControls, newHeaderControls);
  fs.writeFileSync(vatPath, vatContent, 'utf8');
  console.log('✓ Successfully added quick period presets to VAT Return page.tsx');
} else {
  console.log('Notice: oldHeaderControls pattern not found or already patched');
}
