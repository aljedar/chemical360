"use client"

import React, { useRef, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Trash2, Edit3, Upload } from "lucide-react"

interface SignaturePadProps {
  value: string | null
  onChange: (value: string | null) => void
}

export function SignaturePad({ value, onChange }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [mode, setMode] = useState<"draw" | "upload">("draw")

  useEffect(() => {
    if (mode === "draw" && canvasRef.current) {
      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.strokeStyle = "#0f172a"
        ctx.lineWidth = 2
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
      }
    }
  }, [mode])

  // Get canvas coordinates
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    
    // Scale because canvas coordinates might differ from layout width/height
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
    
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const { x, y } = getCoordinates(e)
    ctx.beginPath()
    ctx.moveTo(x, y)
    setIsDrawing(true)
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return
    e.preventDefault()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    const { x, y } = getCoordinates(e)
    ctx.lineTo(x, y)
    ctx.stroke()
  }

  const stopDrawing = () => {
    if (!isDrawing) return
    setIsDrawing(false)
    
    // Generate Base64
    const canvas = canvasRef.current
    if (canvas) {
      const dataUrl = canvas.toDataURL("image/png")
      onChange(dataUrl)
    }
  }

  const clearCanvas = () => {
    const canvas = canvasRef.current
    if (canvas) {
      const ctx = canvas.getContext("2d")
      if (ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        onChange(null)
      }
    }
  }

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (event) => {
        const img = new Image()
        img.onload = () => {
          const canvas = document.createElement('canvas')
          let width = img.width
          let height = img.height
          
          const MAX_WIDTH = 800
          const MAX_HEIGHT = 800
          
          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width
              width = MAX_WIDTH
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height
              height = MAX_HEIGHT
            }
          }
          
          canvas.width = width
          canvas.height = height
          
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height)
            // Compress to PNG to preserve transparency if it's a signature
            onChange(canvas.toDataURL('image/png', 0.7))
          } else {
            // Fallback if canvas fails
            onChange(event.target?.result as string)
          }
        }
        img.src = event.target?.result as string
      }
      reader.readAsDataURL(file)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <Button
            type="button"
            variant={mode === "draw" ? "default" : "outline"}
            className="rounded-xl text-xs uppercase font-black tracking-widest gap-2"
            onClick={() => { setMode("draw"); onChange(null); }}
          >
            <Edit3 className="h-3 w-3" /> Draw Signature
          </Button>
          <Button
            type="button"
            variant={mode === "upload" ? "default" : "outline"}
            className="rounded-xl text-xs uppercase font-black tracking-widest gap-2"
            onClick={() => { setMode("upload"); onChange(null); }}
          >
            <Upload className="h-3 w-3" /> Upload Image
          </Button>
        </div>
        {mode === "draw" && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearCanvas}
            className="text-slate-400 hover:text-red-500 rounded-xl"
          >
            <Trash2 className="h-4 w-4 mr-2" /> Clear
          </Button>
        )}
      </div>

      <div className="border-2 border-dashed border-slate-200 rounded-2xl overflow-hidden bg-slate-50 min-h-[140px] flex items-center justify-center relative">
        {mode === "draw" ? (
          <canvas
            ref={canvasRef}
            width={600}
            height={200}
            className="w-full h-[140px] cursor-crosshair touch-none bg-white"
            onMouseDown={startDrawing}
            onMouseMove={draw}
            onMouseUp={stopDrawing}
            onMouseLeave={stopDrawing}
            onTouchStart={startDrawing}
            onTouchMove={draw}
            onTouchEnd={stopDrawing}
          />
        ) : (
          <div className="p-6 text-center w-full">
            {value ? (
              <div className="relative inline-block border rounded-xl p-2 bg-white">
                <img src={value} alt="Signature Upload" className="max-h-[100px] w-auto mx-auto mix-blend-multiply" />
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                  onClick={() => onChange(null)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className="cursor-pointer flex flex-col items-center justify-center space-y-2">
                <Upload className="h-8 w-8 text-slate-400" />
                <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Select Signature File</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>
        )}
        
        {!value && mode === "draw" && (
          <span className="absolute pointer-events-none text-[10px] font-black uppercase tracking-widest text-slate-300">
            Sign inside this area
          </span>
        )}
      </div>
    </div>
  )
}
