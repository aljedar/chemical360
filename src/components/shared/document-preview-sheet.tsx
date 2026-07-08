"use client"
import { X } from "lucide-react"
import { useEffect, useState } from "react"

interface DocumentPreviewSheetProps {
  url: string | null
  onClose: () => void
}

export function DocumentPreviewSheet({ url, onClose }: DocumentPreviewSheetProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeUrl, setActiveUrl] = useState<string | null>(null)

  useEffect(() => {
    if (url) {
      setActiveUrl(url)
      // Small delay to ensure the component is mounted before starting the transition
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setIsOpen(true))
      })
      document.body.style.overflow = "hidden"
    } else {
      setIsOpen(false)
      document.body.style.overflow = "unset"
    }
  }, [url])

  const handleClose = () => {
    setIsOpen(false)
    setTimeout(() => {
      setActiveUrl(null)
      onClose()
    }, 300) // Matches transition duration
  }

  // Use activeUrl instead of url to keep the iframe mounted while sliding out
  if (!activeUrl && !url) return null;
  const renderUrl = url || activeUrl;
  const finalUrl = renderUrl + (renderUrl!.includes('?') ? '&' : '?') + 'previewMode=true'
  
  return (
    <div className={`fixed inset-0 z-[100] flex justify-end ${isOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}>
      <div 
        className={`absolute inset-0 bg-slate-900/30 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`} 
        onClick={handleClose}
      />
      
      <div 
        className={`relative w-[95vw] sm:w-[85vw] sm:max-w-[1400px] h-full bg-[#f8f9fd] shadow-2xl flex flex-col border-l border-slate-200 transition-transform duration-300 ease-in-out ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="bg-white border-b border-slate-200 p-3 flex items-center justify-between shadow-sm z-10 shrink-0">
          <span className="text-xs font-bold text-[#17686F] uppercase tracking-widest ml-2 flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-[#17686F] animate-pulse"></div>
            Document Preview
          </span>
          <button 
            onClick={handleClose}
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
