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
