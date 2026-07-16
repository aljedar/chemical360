import * as React from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"

export const OFFICIAL_SIGNATORIES = [
  "Raphael Constantine",
  "Elizabeth Garcia",
  "Joel Valenzuela",
  "Ricky Reyes"
]

interface SignatureSelectorProps {
  value: string
  onChange: (value: string) => void
  disabled?: boolean
  className?: string
  placeholder?: string
  label?: string
  previewLabel?: string
  largePreview?: boolean
}

export function SignatureSelector({ 
  value, 
  onChange, 
  disabled, 
  className, 
  placeholder = "SELECT SIGNEE...",
  label,
  previewLabel,
  largePreview = false
}: SignatureSelectorProps) {
  const signatureImage = value ? `/signatures/${value.replace(/ /g, '_')}.png` : null

  return (
    <div className={cn("w-full", largePreview ? "flex flex-col gap-4" : "grid grid-cols-2 gap-4")}>
      {/* Selector Column */}
      <div className="space-y-2 flex flex-col w-full">
        {label && <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">{label}</Label>}
        <div className="relative group w-full flex-1">
          <Select onValueChange={onChange} value={value} disabled={disabled}>
            <SelectTrigger className={cn("bg-white border-slate-200 h-11 text-xs font-bold text-[#1D3534] focus:ring-1 focus:ring-[#17686F]/20 w-full", className)}>
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {OFFICIAL_SIGNATORIES.map(name => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Preview Column */}
      <div className="space-y-2 flex flex-col w-full">
        {previewLabel && <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">{previewLabel}</Label>}
        <div className={cn(
          "rounded-xl border border-dashed border-slate-200 bg-slate-50/50 flex items-center justify-center overflow-hidden transition-all w-full flex-1",
          largePreview ? "h-32" : (className?.includes("h-10") ? "h-10" : (className?.includes("h-14") ? "h-14" : "h-11"))
        )}>
          {signatureImage ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img 
              src={signatureImage} 
              alt="Signature" 
              className={cn("w-auto object-contain mix-blend-multiply", largePreview ? "h-[90%]" : "h-[80%]")} 
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none'
              }}
            />
          ) : (
             <div className="text-center space-y-2 opacity-30 flex flex-col items-center justify-center h-full w-full">
               <p className="text-[9px] font-black uppercase tracking-widest px-2 text-center text-slate-400">Preview</p>
             </div>
          )}
        </div>
      </div>
    </div>
  )
}
