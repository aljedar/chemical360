import { withAuth } from "next-auth/middleware"

export default withAuth({
  secret: process.env.NEXTAUTH_SECRET || "f638c2676-b126-4e25-b0c2-bdee68045669",
})

export const config = {
  // Protect all /dashboard routes and /api routes (except /api/auth, /api/pusher, /api/cron)
  matcher: [
    "/dashboard/:path*",
    "/api/((?!auth|pusher|cron).*)",
  ]
}
