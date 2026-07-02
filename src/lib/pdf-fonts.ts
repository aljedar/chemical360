import { Font } from "@react-pdf/renderer"

const getBaseUrl = () => {
  if (typeof window !== 'undefined') return window.location.origin
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`
  return 'http://localhost:3000'
}

let fontsRegistered = false

export const registerPdfFonts = () => {
  if (fontsRegistered) return
  
  const baseUrl = getBaseUrl()

  Font.register({
    family: 'Calibri',
    fonts: [
      { src: `${baseUrl}/fonts/calibril.ttf`, fontWeight: 'light' },
      { src: `${baseUrl}/fonts/calibri.ttf`, fontWeight: 'normal' },
      { src: `${baseUrl}/fonts/calibrib.ttf`, fontWeight: 'bold' }
    ]
  })

  fontsRegistered = true
}
