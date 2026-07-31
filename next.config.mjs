/** @type {import('next').NextConfig} */
const nextConfig = {
    eslint: {
        ignoreDuringBuilds: true,
    },
    // Basic config to isolate the crash
    experimental: {
        serverComponentsExternalPackages: ["puppeteer-core", "@sparticuz/chromium-min"],
        optimizePackageImports: ["lucide-react", "recharts", "@radix-ui/react-icons", "date-fns"]
    },
    env: {
        NEXTAUTH_URL: process.env.NEXTAUTH_URL || 'http://localhost:3000',
    },
    async headers() {
      return [
        {
          source: '/(.*)',
          headers: [
            { key: 'X-Content-Type-Options', value: 'nosniff' },
            { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
            { key: 'X-XSS-Protection', value: '1; mode=block' },
            { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' },
            { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
            { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; font-src 'self' data:; connect-src 'self' https:;" },
          ],
        },
      ]
    },
    async redirects() {
      return [
        {
          source: '/dashboard/accounts/reports',
          destination: '/dashboard/accounts/reports/subledger',
          permanent: true,
        },
        {
          source: '/dashboard/accounts',
          destination: '/dashboard/accounts/chart',
          permanent: true,
        },
        {
          source: '/dashboard/engineering',
          destination: '/dashboard/engineering/bom',
          permanent: true,
        },
        {
          source: '/dashboard/inventory',
          destination: '/dashboard/stock',
          permanent: true,
        },
        {
          source: '/dashboard/crm/clients',
          destination: '/dashboard/clients',
          permanent: true,
        },
        {
          source: '/dashboard/crm/contacts',
          destination: '/dashboard/contacts',
          permanent: true,
        },
      ]
    },
};

export default nextConfig;
