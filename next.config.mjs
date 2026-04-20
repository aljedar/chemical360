/** @type {import('next').NextConfig} */
const nextConfig = {
    eslint: {
        ignoreDuringBuilds: true,
    },
    // Basic config to isolate the crash
    experimental: {
        optimizePackageImports: ["lucide-react", "recharts", "@radix-ui/react-icons", "date-fns"]
    }
};

export default nextConfig;
