"use client"
import { X } from "lucide-react"
import { useEffect } from "react"

interface DocumentPreviewSheetProps {
  url: string | null
  onClose: () => void
}

export function DocumentPreviewSheet({ url, onClose }: DocumentPreviewSheetProps) {
  useEffect(() => {
    if (url) {
      document.body.style.overflow = "hidden"
    } else {
      document.body.style.overflow = "unset"
    }
    return () => { document.body.style.overflow = "unset" }
  }, [url])

  if (!url) return null;
  const finalUrl = url + (url.includes('?') ? '&' : '?') + 'previewMode=true'
  
  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div 
        className="absolute inset-0 bg-slate-900/30 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />
      
      <div className="relative w-[95vw] sm:max-w-[1000px] h-full bg-[#f8f9fd] shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-300">
        <div className="bg-white border-b border-slate-200 p-3 flex items-center justify-between shadow-sm z-10 shrink-0">
          <span className="text-xs font-bold text-[#17686F] uppercase tracking-widest ml-2 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#17686F] animate-pulse"></div>
            Document Preview
          </span>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 w-full relative overflow-hidden bg-[#f8f9fd]">
          <iframe 
            src={finalUrl} 
            className="absolute inset-0 w-full h-full border-0" 
            title="Document Preview"
          />
        </div>
      </div>
    </div>
  )
}
