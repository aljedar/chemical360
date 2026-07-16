import * as React from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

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
}

export function SignatureSelector({ value, onChange, disabled, className, placeholder = "SELECT SIGNEE..." }: SignatureSelectorProps) {
  const signatureImage = value ? `/signatures/${value.replace(/ /g, '_')}.png` : null

  return (
    <div className="relative group w-full">
      <Select onValueChange={onChange} value={value} disabled={disabled}>
        <SelectTrigger className={cn("bg-white border-slate-200 h-11 text-xs font-bold text-[#1D3534] pr-14 focus:ring-1 focus:ring-[#17686F]/20", className)}>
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
      
      {value && signatureImage && (
        <div className="absolute right-8 top-1/2 -translate-y-1/2 pointer-events-none bg-white p-0.5 rounded-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={signatureImage} 
            alt="Signature" 
            className="h-6 w-auto mix-blend-multiply object-contain" 
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = 'none'
            }}
          />
        </div>
      )}
    </div>
  )
}
