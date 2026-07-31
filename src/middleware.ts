import { withAuth } from "next-auth/middleware"

export default withAuth({
  secret: process.env.NEXTAUTH_SECRET,
})

export const config = {
  // Protect all /dashboard routes and /api routes (except /api/auth, /api/pusher, /api/cron)
  matcher: [
    "/dashboard/:path*",
    "/api/((?!auth|pusher|cron).*)",
  ]
}
