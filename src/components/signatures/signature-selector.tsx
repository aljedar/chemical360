"use client"
import * as React from "react"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Upload, PenTool, Image as ImageIcon, Eraser, Check, ChevronsUpDown } from "lucide-react"
import dynamic from 'next/dynamic'

const SignatureCanvas = dynamic(() => import('./signature-wrapper'), { ssr: false })

export const OFFICIAL_SIGNATORIES = [
  "Accounts Department",
  "Raphael Constantine",
  "Elizabeth Garcia",
  "Joel Valenzuela",
  "Ricky Reyes"
]

interface SignatureSelectorProps {
  value: string
  onChange: (value: string) => void
  onSignatureChange?: (base64: string | null) => void
  disabled?: boolean
  className?: string
  placeholder?: string
  label?: string
  previewLabel?: string
  largePreview?: boolean
  options?: string[]
}

export function SignatureSelector({ 
  value, 
  onChange, 
  onSignatureChange,
  disabled, 
  className, 
  placeholder = "SELECT SIGNEE...",
  label = "Signatory Name",
  previewLabel = "Signature Preview",
  largePreview = false,
  options
}: SignatureSelectorProps) {
  const [activeTab, setActiveTab] = React.useState("auto")
  const sigCanvas = React.useRef<any>(null)
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  
  const [drawnSignature, setDrawnSignature] = React.useState<string | null>(null)
  const [uploadedSignature, setUploadedSignature] = React.useState<string | null>(null)
  const [imageError, setImageError] = React.useState(false)
  const [imageLoaded, setImageLoaded] = React.useState(false)

  // Current auto signature
  const currentAutoSignature = value ? `/signatures/${value.replace(/ /g, '_')}.png` : null

  React.useEffect(() => { 
    setImageError(false)
    setImageLoaded(false)
  }, [value])

  // Use a ref to store the latest callback to avoid infinite loops
  const onSignatureChangeRef = React.useRef(onSignatureChange)
  React.useEffect(() => {
    onSignatureChangeRef.current = onSignatureChange
  }, [onSignatureChange])

  // Emit the active signature whenever it changes
  React.useEffect(() => {
    const changeFn = onSignatureChangeRef.current
    if (!changeFn) return
    
    if (activeTab === "auto") {
      changeFn(imageLoaded && !imageError ? currentAutoSignature : null)
    } else if (activeTab === "draw") {
      changeFn(drawnSignature)
    } else if (activeTab === "upload") {
      changeFn(uploadedSignature)
    }
  }, [activeTab, currentAutoSignature, drawnSignature, uploadedSignature, imageLoaded, imageError])

  const clearCanvas = () => {
    sigCanvas.current?.clear()
    setDrawnSignature(null)
  }

  const handleEndDrawing = () => {
    setTimeout(() => {
      if (sigCanvas.current && typeof sigCanvas.current.isEmpty === 'function') {
        if (sigCanvas.current.isEmpty()) {
          setDrawnSignature(null)
        } else {
          try {
            setDrawnSignature(sigCanvas.current.getCanvas().toDataURL('image/png'))
          } catch (e) {
            console.error("Signature canvas error:", e)
          }
        }
      }
    }, 50) // Small delay to ensure drawing is committed
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        setUploadedSignature(event.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const [comboboxOpen, setComboboxOpen] = React.useState(false)

  const signatoriesList = options || OFFICIAL_SIGNATORIES

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full">
      {/* LEFT COLUMN: Input Control */}
      <div className="space-y-5">
        <div className="space-y-2">
          {label && <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">{label}</Label>}
          <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={comboboxOpen}
                disabled={disabled}
                className={cn(
                  "w-full justify-between transition-all focus:ring-[#17686F]/20 h-12 text-sm font-bold text-[#1D3534] border-slate-200 bg-white",
                  !value && "text-slate-500",
                  className
                )}
              >
                {value ? value : placeholder}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0 rounded-2xl border border-slate-100 bg-white shadow-2xl z-[99999]" align="start">
              <Command className="bg-white rounded-2xl">
                <CommandInput placeholder="Search signee..." className="h-12 border-none ring-0 focus:ring-0" />
                <CommandList>
                  <CommandEmpty className="py-6 text-center text-sm font-medium text-slate-500">No signee found.</CommandEmpty>
                  <CommandGroup className="max-h-[300px] overflow-auto p-2 custom-scrollbar">
                    {signatoriesList.map((name: string) => (
                      <CommandItem
                        key={name}
                        value={name}
                        onSelect={() => {
                          onChange(name)
                          setComboboxOpen(false)
                        }}
                        className="rounded-xl px-4 py-3 cursor-pointer mb-1 hover:bg-[#17686F]/5 aria-selected:bg-[#17686F]/5 aria-selected:text-[#17686F]"
                      >
                        <Check
                          className={cn(
                            "mr-3 h-4 w-4",
                            value === name ? "opacity-100 text-[#17686F]" : "opacity-0"
                          )}
                        />
                        <span className="font-bold text-xs">{name}</span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Signature Method</Label>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-3 h-12 rounded-xl mb-4 p-1 bg-slate-100">
              <TabsTrigger value="auto" className="rounded-lg text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">
                Auto
              </TabsTrigger>
              <TabsTrigger value="upload" className="rounded-lg text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">
                Upload
              </TabsTrigger>
              <TabsTrigger value="draw" className="rounded-lg text-[10px] font-bold uppercase tracking-widest data-[state=active]:bg-white data-[state=active]:text-[#17686F] data-[state=active]:shadow-sm transition-all h-full">
                Draw
              </TabsTrigger>
            </TabsList>

            <TabsContent value="auto" className="mt-0">
              <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-3 rounded-xl border border-emerald-100/50">
                <Check className="h-3.5 w-3.5" /> {value ? "Auto-loading from profile" : "Select a signee above"}
              </div>
            </TabsContent>

            <TabsContent value="upload" className="mt-0">
              <div className="flex flex-col gap-3">
                <input 
                  type="file" 
                  accept="image/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                />
                <Button 
                  type="button"
                  variant="outline" 
                  className={cn("w-full gap-2 transition-all hover:bg-slate-50", className)}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={disabled}
                >
                  <Upload className="h-4 w-4" />
                  {uploadedSignature ? "Change Image" : "Upload Image"}
                </Button>
                {uploadedSignature && (
                  <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-3 py-2 rounded-lg">
                    <Check className="h-3 w-3" /> Image Uploaded
                  </div>
                )}
              </div>
            </TabsContent>

            <TabsContent value="draw" className="mt-0">
              <div className="space-y-3">
                <div 
                  className={cn(
                    "w-full rounded-xl border border-slate-200 bg-white overflow-hidden relative touch-none",
                    largePreview ? "h-40" : "h-32"
                  )}
                  onMouseUp={handleEndDrawing}
                  onTouchEnd={handleEndDrawing}
                  onMouseLeave={handleEndDrawing}
                >
                  <SignatureCanvas 
                    // @ts-ignore
                    canvasRef={sigCanvas}
                    onEnd={handleEndDrawing}
                    canvasProps={{
                      className: 'w-full h-full cursor-crosshair'
                    }}
                    backgroundColor="transparent"
                    penColor="#000000"
                  />
                  {!drawnSignature && (
                    <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                      <span className="text-slate-200 text-sm font-medium opacity-50 flex items-center gap-2">
                        <PenTool className="h-4 w-4" /> Sign Here
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex justify-end">
                  <Button 
                    type="button"
                    variant="ghost" 
                    size="sm" 
                    onClick={clearCanvas}
                    className="h-8 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg gap-1.5"
                    disabled={disabled}
                  >
                    <Eraser className="h-3.5 w-3.5" /> Clear
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* RIGHT COLUMN: Preview Control */}
      <div className="space-y-2">
        <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">{previewLabel}</Label>
        <div className={cn(
          "w-full bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 flex items-center justify-center overflow-hidden relative transition-all duration-300",
          largePreview ? "h-40" : "h-32"
        )}>
          {activeTab === "auto" ? (
            currentAutoSignature ? (
              !imageError ? (
                <img 
                  src={currentAutoSignature} 
                  alt="Signature" 
                  className="h-full w-full object-contain p-4 mix-blend-multiply" 
                  onLoad={() => setImageLoaded(true)}
                  onError={() => setImageError(true)}
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-rose-300">
                  <ImageIcon className="h-8 w-8 opacity-20" />
                  <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Not Configured</span>
                </div>
              )
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-300">
                <ImageIcon className="h-8 w-8 opacity-20" />
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">No Selection</span>
              </div>
            )
          ) : activeTab === "upload" ? (
            uploadedSignature ? (
              <img src={uploadedSignature} alt="Signature" className="h-full w-full object-contain p-4 mix-blend-multiply" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-300">
                <ImageIcon className="h-8 w-8 opacity-20" />
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Upload Pending</span>
              </div>
            )
          ) : activeTab === "draw" ? (
            drawnSignature ? (
              <img src={drawnSignature} alt="Signature" className="h-full w-full object-contain p-4 mix-blend-multiply" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-300">
                <PenTool className="h-8 w-8 opacity-20" />
                <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Draw Signature</span>
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  )
}
