"use client"

import * as React from "react"
import { AlertCircle, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface ErrorBoundaryProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  error: Error | null
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error("ErrorBoundary caught an error", error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback
      }

      return (
        <div className="flex flex-col items-center justify-center p-12 min-h-[400px] bg-white rounded-[2rem] border border-slate-100 shadow-sm space-y-6 text-center animate-in fade-in duration-500">
          <div className="h-16 w-16 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center">
            <AlertCircle className="h-8 w-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-[#1D3534]">Something went wrong</h2>
            <p className="text-sm text-slate-500 max-w-xs mx-auto">
              This module encountered an unexpected error. Our engineering team has been notified.
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => this.setState({ hasError: false, error: null })}
            className="rounded-xl border-slate-200 text-[#17686F] font-bold uppercase text-[10px] tracking-widest gap-2"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reload Module
          </Button>
          {process.env.NODE_ENV === "development" && (
            <pre className="mt-4 p-4 bg-slate-50 rounded-xl text-left text-[10px] text-rose-600 font-mono overflow-auto max-w-full">
              {this.state.error?.message}
            </pre>
          )}
        </div>
      )
    }

    return this.props.children
  }
}
