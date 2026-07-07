import { NextResponse } from "next/server"

// TEMPORARY — reveals the DATABASE_URL so you can copy it into .env
// DELETE this file immediately after copying the URL
export async function GET() {
  const url = process.env.DATABASE_URL ?? "NOT SET"
  // Mask the password for safety — show host + db name only
  const safe = url.replace(/:([^@]+)@/, ":****@")
  return NextResponse.json({ 
    DATABASE_URL_MASKED: safe,
    note: "Copy the full URL from Vercel dashboard → Settings → Environment Variables → DATABASE_URL → Reveal. Then paste into your local .env file."
  })
}
