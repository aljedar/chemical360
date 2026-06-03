const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, 'src', 'components', 'item-master', 'edit-item-dialog.tsx');
let content = fs.readFileSync(file, 'utf8');

// We will do some specific replacements for edit-item-dialog.tsx

const replacements = [
    {
        search: /<Select onValueChange=\{field\.onChange\} value=\{field\.value\} disabled=\{!watched\.family\}>\s*<FormControl>\s*<SelectTrigger className=\{inputStyle\}>\s*<SelectValue placeholder="Component Category\.\.\." \/>\s*<\/SelectTrigger>\s*<\/FormControl>\s*<SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">\s*\{categories\.map\(c => <SelectItem key=\{c\} value=\{c\}>\{c\}<\/SelectItem>\)\}\s*<\/SelectContent>\s*<\/Select>/g,
        replace: `<FormItem><Select onValueChange={field.onChange} value={field.value} disabled={!watched.family}><FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Component Category..." /></SelectTrigger></FormControl><SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">{categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select><FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" /></FormItem>`
    },
    {
        search: /<Select onValueChange=\{field\.onChange\} value=\{field\.value\} disabled=\{!watched\.category\}>\s*<FormControl>\s*<SelectTrigger className=\{inputStyle\}>\s*<SelectValue placeholder="Technical Type\.\.\." \/>\s*<\/SelectTrigger>\s*<\/FormControl>\s*<SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">\s*\{types\.map\(\(t: any\) => <SelectItem key=\{t\} value=\{t\}>\{t\}<\/SelectItem>\)\}\s*<\/SelectContent>\s*<\/Select>/g,
        replace: `<FormItem><Select onValueChange={field.onChange} value={field.value} disabled={!watched.category}><FormControl><SelectTrigger className={inputStyle}><SelectValue placeholder="Technical Type..." /></SelectTrigger></FormControl><SelectContent className="bg-white border-slate-100 rounded-xl shadow-2xl">{types.map((t: any) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select><FormMessage className="text-[8px] font-bold text-rose-500 uppercase mt-1 ml-1" /></FormItem>`
    }
];

replacements.forEach(r => {
    content = content.replace(r.search, r.replace);
});

fs.writeFileSync(file, content);
console.log('Fixed category and type');
