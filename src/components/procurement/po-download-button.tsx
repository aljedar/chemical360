"use client"

import { useState } from "react"
import { Download, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"

interface PODownloadButtonProps {
  poId: string
  variant?: "ghost" | "outline" | "default"
  size?: "icon" | "sm" | "default"
  className?: string
}

export function PODownloadButton({ 
  poId, 
  variant = "ghost", 
  size = "icon",
  className 
}: PODownloadButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleDownload = () => {
    window.open(`/dashboard/procurement/${poId}/pdf`, '_blank')
  }

  return (
    <Button 
      variant={variant} 
      size={size} 
      className={className}
      onClick={handleDownload}
      disabled={isLoading}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Download className="h-4 w-4" />
      )}
    </Button>
  )
}
