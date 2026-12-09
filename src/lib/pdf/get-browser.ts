import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import puppeteer, { Browser } from "puppeteer-core"
import chromium from "@sparticuz/chromium-min"
import { NextResponse } from "next/server"

// Singleton promise lock to avoid race-conditions when extracting Chromium on serverless
let chromiumExtractionPromise: Promise<string> | null = null

async function getChromiumExecutablePath(): Promise<string> {
  if (chromiumExtractionPromise) {
    return chromiumExtractionPromise
  }

  chromiumExtractionPromise = (async () => {
    const chromiumPath = path.join(os.tmpdir(), "chromium")
    if (fs.existsSync(chromiumPath)) {
      try {
        const stats = fs.statSync(chromiumPath)
        // If file is valid and complete (> 20MB)
        if (stats.size > 20000000) {
          return chromiumPath
        }
      } catch {
        // file could be in flux
      }
    }

    return await chromium.executablePath(
      "https://github.com/Sparticuz/chromium/releases/download/v132.0.0/chromium-v132.0.0-pack.tar"
    )
  })()

  return chromiumExtractionPromise
}

function findLocalBrowserExecutable(): string {
  const candidates = [
    process.env.CHROME_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean) as string[]

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate
    }
  }
  return "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe"
}

export async function launchPdfBrowser(): Promise<Browser> {
  const isLocal = process.env.NODE_ENV === "development" || !process.env.VERCEL

  let retries = 3
  while (retries > 0) {
    try {
      if (isLocal) {
        return await puppeteer.launch({
          args: ["--no-sandbox", "--disable-setuid-sandbox"],
          executablePath: findLocalBrowserExecutable(),
          headless: true,
        })
      }

      const executablePath = await getChromiumExecutablePath()
      return await puppeteer.launch({
        args: [
          ...chromium.args,
          "--disable-gpu",
          "--disable-dev-shm-usage",
          "--no-sandbox",
          "--no-zygote",
          "--single-process",
        ],
        executablePath,
        headless: true,
      })
    } catch (err: unknown) {
      const errorMsg = (err as Error)?.message || ""
      if (errorMsg.includes("ETXTBSY") && retries > 1) {
        console.warn("[PDF Browser] Caught ETXTBSY, retrying in 600ms...", errorMsg)
        await new Promise((resolve) => setTimeout(resolve, 600))
        retries--
        continue
      }
      throw err
    }
  }

  throw new Error("Failed to launch PDF browser after retries")
}

export async function generatePdfFromUrl(url: string, cookieHeader?: string): Promise<Buffer> {
  const browser = await launchPdfBrowser()
  try {
    const page = await browser.newPage()
    if (cookieHeader) {
      await page.setExtraHTTPHeaders({ cookie: cookieHeader })
    }
    await page.goto(url, { waitUntil: "networkidle0" })
    const pdfBuffer = await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "0px",
        bottom: "0px",
        left: "0px",
        right: "0px",
      },
    })
    return Buffer.from(pdfBuffer)
  } finally {
    await browser.close().catch(() => {})
  }
}

export function sanitizeFilename(name: string): string {
  return (name || "document")
    .replace(/[/\\?%*:|"<>]/g, "-")
    .replace(/\s+/g, "_")
    .replace(/-+/g, "-")
}

export function createPdfResponse(buffer: Buffer, rawFileName: string) {
  const sanitized = sanitizeFilename(rawFileName)
  const cleanFileName = sanitized.endsWith(".pdf") ? sanitized : `${sanitized}.pdf`

  return new NextResponse(buffer as any, {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${cleanFileName}"; filename*=UTF-8''${encodeURIComponent(cleanFileName)}`,
      "Content-Length": buffer.length.toString(),
      "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      Pragma: "no-cache",
      Expires: "0",
    },
  })
}


