export { default } from "next-auth/middleware"

export const config = {
  // Protect all /dashboard routes and /api routes (except /api/auth, /api/pusher, etc.)
  matcher: [
    "/dashboard/:path*",
    "/api/((?!auth|pusher|cron).*)",
  ]
}
