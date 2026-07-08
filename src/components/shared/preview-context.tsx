"use client"
import React, { createContext, useContext, useState } from "react"
import { DocumentPreviewSheet } from "./document-preview-sheet"

interface PreviewContextType {
  previewUrl: string | null
  setPreviewUrl: (url: string | null) => void
}

const PreviewContext = createContext<PreviewContextType>({ previewUrl: null, setPreviewUrl: () => {} })

export function PreviewProvider({ children }: { children: React.ReactNode }) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  return (
    <PreviewContext.Provider value={{ previewUrl, setPreviewUrl }}>
      {children}
      <DocumentPreviewSheet url={previewUrl} onClose={() => setPreviewUrl(null)} />
    </PreviewContext.Provider>
  )
}

export function usePreview() { 
  return useContext(PreviewContext) 
}
