"use client"
import React from "react"
import { usePreview } from "./preview-context"

interface PreviewLinkProps {
  href: string
  children: React.ReactNode
  className?: string
  asButton?: boolean
  title?: string
}

export function PreviewLink({ href, children, className, asButton = false, title }: PreviewLinkProps) {
  const { setPreviewUrl } = usePreview()
  
  if (asButton) {
    return (
      <button 
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPreviewUrl(href); }} 
        className={className} 
        type="button"
        title={title}
      >
        {children}
      </button>
    )
  }

  return (
    <a 
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setPreviewUrl(href); }}
      href={href}
      className={className}
      title={title}
    >
      {children}
    </a>
  )
}
