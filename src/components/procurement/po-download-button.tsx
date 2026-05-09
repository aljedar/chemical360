"use client"

import { useState } from "react"
import { Download, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getFullPurchaseOrder } from "@/app/actions/procurement"
import { exportPurchaseOrderPDF } from "@/lib/utils/pdf-export"
import { toast } from "sonner"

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

  const handleDownload = async () => {
    setIsLoading(true)
    try {
      const po = await getFullPurchaseOrder(poId)
      if (!po) {
        toast.error("Failed to fetch Purchase Order details")
        return
      }
      
      // Map data if needed to match exportPurchaseOrderPDF expectations
      // The po from getFullPurchaseOrder should have items, supplier, etc.
      exportPurchaseOrderPDF(po)
      toast.success("PO Downloaded successfully")
    } catch (error) {
      console.error("Download error:", error)
      toast.error("An error occurred during download")
    } finally {
      setIsLoading(false)
    }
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
