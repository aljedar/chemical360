/** @type {import('next').NextConfig} */
const nextConfig = {
    eslint: {
        ignoreDuringBuilds: true,
    },
    // Basic config to isolate the crash
    experimental: {
        optimizePackageImports: ["lucide-react", "recharts", "@radix-ui/react-icons", "date-fns"]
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
