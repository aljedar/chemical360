import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "—";
  // Remove non-numeric characters except +
  const cleaned = phone.replace(/[^\d+]/g, "");
  
  // Basic formatting for international numbers
  if (cleaned.startsWith("+")) {
    // Expected format +XXX XX XXX XXXX or similar
    // We'll just return it cleaned if it has a plus
    return cleaned;
  }
  
  // Default fallback if no special formatting applies
  return cleaned;
}

export function getSupplierClassColor(className?: string | null) {
  switch (className?.toUpperCase()) {
    case 'A': return "bg-emerald-50 text-emerald-700 border-emerald-200"
    case 'B': return "bg-blue-50 text-blue-700 border-blue-200"
    case 'C': return "bg-amber-50 text-amber-700 border-amber-200"
    default: return "bg-slate-50 text-slate-700 border-slate-200"
  }
}

export function formatDate(date: any, fallback: string = "—"): string {
  if (!date) return fallback;
  const d = new Date(date);
  if (isNaN(d.getTime())) return fallback;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function sanitizeClientCode(code: string | null | undefined, clientName?: string | null): string {
  const trimmed = code ? code.trim() : ""
  // If code is numeric (e.g. 12050004) or empty, derive 3-letter uppercase prefix from client name
  if (!trimmed || /^\d+$/.test(trimmed)) {
    if (!clientName) return "GEN"
    const words = clientName
      .trim()
      .split(/\s+/)
      .filter(w => !['llc', 'l.l.c', 'inc', 'ltd', 'co', 'corp', 'fze', 'fz-llc', 'fzc', 'group', 'trading'].includes(w.toLowerCase()))
    if (words.length >= 3) return (words[0][0] + words[1][0] + words[2][0]).toUpperCase()
    if (words.length === 2) return (words[0].slice(0, 2) + words[1][0]).toUpperCase()
    if (words.length === 1 && words[0].length >= 3) return words[0].slice(0, 3).toUpperCase()
    return "GEN"
  }
  return trimmed.toUpperCase()
}
