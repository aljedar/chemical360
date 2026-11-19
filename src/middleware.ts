import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const role = req.nextauth.token?.role
    const pathname = req.nextUrl.pathname

    if (role === "HR") {
      // Allow API routes needed for nextauth or public resources
      if (pathname.startsWith("/api/")) {
        return NextResponse.next()
      }

      // If user accesses /dashboard or any non-HR dashboard page, redirect directly to /dashboard/hr
      if (pathname === "/dashboard" || pathname === "/dashboard/") {
        return NextResponse.redirect(new URL("/dashboard/hr", req.url))
      }

      if (pathname.startsWith("/dashboard") && !pathname.startsWith("/dashboard/hr")) {
        return NextResponse.redirect(new URL("/dashboard/hr", req.url))
      }
    }

    return NextResponse.next()
  },
  {
    secret: process.env.NEXTAUTH_SECRET || "f638c2676-b126-4e25-b0c2-bdee68045669",
    callbacks: {
      authorized: ({ token }) => !!token,
    },
  }
)

export const config = {
  // Protect all /dashboard routes and /api routes (except /api/auth, /api/pusher, /api/cron)
  matcher: [
    "/dashboard/:path*",
    "/api/((?!auth|pusher|cron).*)",
  ]
}
