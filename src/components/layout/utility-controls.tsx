"use client"

/* eslint-disable @typescript-eslint/no-explicit-any */
import * as React from "react"
import { Search, Loader2, FileDown } from "lucide-react"
import { globalSearch, getExportData } from "@/app/actions/utility"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function GlobalSearch() {
  const [query, setQuery] = React.useState("")
  const [results, setResults] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(false)
  const [open, setOpen] = React.useState(false)
  const router = useRouter()

  React.useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length > 1) {
        setLoading(true)
        const res = await globalSearch(query)
        setResults(res)
        setLoading(false)
        setOpen(true)
      } else {
        setResults([])
        setOpen(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <div className="relative w-full max-w-sm ml-4">
      <div className="relative flex items-center group">
        <Search className="absolute left-3.5 h-4 w-4 text-indigo-400/60 group-hover:text-indigo-600 transition-colors" />
        <Input
          type="search"
          placeholder="Intelligence Search..."
          className="w-full rounded-xl bg-indigo-50/10 hover:bg-white pl-10 pr-10 focus-visible:ring-4 focus-visible:ring-indigo-100/50 shadow-sm border-indigo-100/20 text-indigo-900 font-medium text-xs h-11 transition-all"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {loading && <Loader2 className="absolute right-3.5 h-4 w-4 animate-spin text-indigo-400" />}
      </div>
      
      {open && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-3 max-h-72 overflow-auto bg-white/95 backdrop-blur-md rounded-2xl border border-indigo-50 shadow-2xl shadow-indigo-200/40 p-2 animate-in fade-in slide-in-from-top-2 duration-200">
          {results.map((res) => (
            <div
              key={`${res.type}-${res.id}`}
              className="p-4 hover:bg-indigo-50/50 rounded-xl cursor-pointer transition-all flex flex-col gap-1 group"
              onClick={() => {
                router.push(res.href)
                setOpen(false)
                setQuery("")
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase text-indigo-400 tracking-widest">{res.type}</span>
                <span className="text-xs font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{res.title}</span>
              </div>
              {res.subtitle && <p className="text-[10px] text-slate-400 font-medium">{res.subtitle}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function ExportCSVButton({ module, filename }: { module: string, filename: string }) {
  const [loading, setLoading] = React.useState(false)

  const handleExport = async () => {
    setLoading(true)
    try {
      const data = await getExportData(module)
      if (!data || data.length === 0) {
        toast.error("No data to export")
        return
      }

      // Simple CSV generation
      const headers = Object.keys(data[0]).join(",")
      const rows = data.map((obj) => Object.values(obj).map(v => `"${v}"`).join(","))
      const csv = [headers, ...rows].join("\n")
      
      const blob = new Blob([csv], { type: 'text/csv' })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.setAttribute('hidden', '')
      a.setAttribute('href', url)
      a.setAttribute('download', `${filename}.csv`)
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      
      toast.success(`${filename}.csv exported successfully`)
    } catch {
      toast.error("Export failed")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Button 
      variant="outline" 
      className="rounded-xl h-12 border-indigo-50 bg-white text-slate-600 hover:bg-slate-50 hover:text-indigo-600 transition-all font-bold uppercase text-[10px] tracking-widest gap-2 shadow-sm px-6"
      onClick={handleExport}
      disabled={loading}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileDown className="h-4 w-4" />}
      Export CSV
    </Button>
  )
}
